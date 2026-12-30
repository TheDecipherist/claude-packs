// A long test run waits for a quiet machine (KWB-582, vsynthgt KF-1820): the governor counts slots, and one test that runs for an
// hour on seven cores holds one of them, so it started on a busy machine and kept it busy. A run is long when CTest has recorded
// that its tests take that long, or when the same command last ran that long or took more cores than its share; a long run is held
// while the governor's own load measure (governor-cpu.mts) is over half the ceiling.
//   longRun(args, cwd, project, dir) -> why it is long, or null        remember(dir, project, args, used, slots)
//   holdWhileLoaded(host, project, why, say)                           timed(command, file) / cpuSecondsOf(text)
import { join, resolve } from 'node:path';
import { buildFolderOf } from './build-folder.mts';
import { budgetOf, type GovernorHost } from './governor-budget.mts';
import { pressure } from './governor-cpu.mts';
import { unseenLoad } from './governor-policy.mts';
import { liveState, napSync, governorDir } from './governor-store.mts';
import { isRecord, readJson, writeJson } from './json.mts';
import { readText } from './files.mts';

/** One test this long, or matched tests this long together, or a command that last ran this long, is a long run. */
export const SLOW_TEST_S = 300;
export const SLOW_RUN_S = 600;
/** A run of at least this long that used this many times its slots in cores took more than its share. */
export const GREEDY_MIN_S = 60;
export const GREEDY_TIMES = 1.5;
/** The load a long run starts under, as a share of the ceiling. */
export const QUIET_SHARE = 0.5;
/** How often a held run looks again, and says why it still waits. */
const LOOK_MS = 5_000;
const SAY_MS = 30_000;
const COST = /^(.+) (\d+) (\d+(?:\.\d+)?(?:e[+-]?\d+)?)$/;

const baseOf = (word: string): string => word.split('/').pop() ?? '';

function valueOf(args: readonly string[], flag: string): string | null {
  const at = args.findIndex((a) => a === flag || a.startsWith(`${flag}=`));
  if (at < 0) return null;
  const word = args[at] ?? '';
  return word === flag ? args[at + 1] ?? null : word.slice(flag.length + 1);
}

const matches = (name: string, pattern: string | null, without: boolean): boolean => {
  if (pattern === null) return !without;
  try { return new RegExp(pattern).test(name); } catch { return !without; }
};

/** The tests a ctest command picks, with the seconds CTest recorded for each. */
function recorded(args: readonly string[], cwd: string): { name: string; seconds: number }[] {
  const dir = valueOf(args, '--test-dir');
  const preset = valueOf(args, '--preset');
  const folder = dir !== null ? resolve(cwd, dir) : preset !== null ? buildFolderOf(['cmake', '--preset', preset], cwd) ?? cwd : cwd;
  const text = readText(join(folder, 'Testing', 'Temporary', 'CTestCostData.txt')) ?? '';
  const only = valueOf(args, '-R');
  const not = valueOf(args, '-E');
  const out: { name: string; seconds: number }[] = [];
  for (const line of text.split('\n')) {
    if (line.startsWith('---')) break;
    const [, name = '', , cost = ''] = COST.exec(line) ?? [];
    if (name && matches(name, only, false) && !matches(name, not, true)) out.push({ name, seconds: Number(cost) });
  }
  return out;
}

function slowTests(args: readonly string[], cwd: string): string | null {
  const at = args.findIndex((a) => baseOf(a) === 'ctest');
  if (at < 0 || args.includes('-N')) return null;
  const tests = recorded(args.slice(at + 1), cwd);
  const longest = tests.reduce<{ name: string; seconds: number } | null>((a, b) => (a && a.seconds >= b.seconds ? a : b), null);
  if (longest && longest.seconds >= SLOW_TEST_S) return `${longest.name} takes ${Math.round(longest.seconds)} s`;
  const sum = tests.reduce((s, t) => s + t.seconds, 0);
  return sum >= SLOW_RUN_S ? `its ${tests.length} tests take ${Math.round(sum)} s` : null;
}

/** What a run took: its wall seconds and its CPU seconds. */
export interface Used { seconds: number; cpu: number }

const storeOf = (dir: string): string => join(dir, 'long-runs.json');
const readStore = (dir: string): Record<string, unknown> => {
  const raw = readJson<unknown>(storeOf(dir));
  return isRecord(raw) ? { ...raw } : {};
};
/** One command of one project, its worktrees counted as the project. */
const keyOf = (project: string, args: readonly string[]): string => `${project.replace(/\/\.claude\/worktrees\/[^/]+$/, '')}\n${args.join(' ')}`;

/** Keeps a run that was long or took more than its share, and forgets the command once a run of it is neither. */
export function remember(dir: string, project: string, args: readonly string[], { seconds, cpu }: Used, slots: number): void {
  const cores = seconds > 0 ? cpu / seconds : 0;
  const long = seconds >= SLOW_RUN_S;
  const greedy = seconds >= GREEDY_MIN_S && cores > slots * GREEDY_TIMES;
  const store = readStore(dir);
  const key = keyOf(project, args);
  if (!long && !greedy && !(key in store)) return;
  if (long || greedy) {
    store[key] = { why: greedy ? `it last took ${cores.toFixed(1)} cores on a share of ${slots}` : `it last took ${Math.round(seconds)} s` };
  } else delete store[key];
  writeJson(storeOf(dir), store);
}

/** Why this run is a long one, or null: CTest's recorded cost, or what the same command did last time. */
export function longRun(args: readonly string[], cwd: string, project: string, dir: string): string | null {
  const before = readStore(dir)[keyOf(project, args)];
  return slowTests(args, cwd) ?? (isRecord(before) && typeof before['why'] === 'string' ? before['why'] : null);
}

/** Waits while the load is over half the ceiling, saying why at once and then every 30 s. */
export function holdWhileLoaded(host: GovernorHost, project: string, why: string, say: (line: string) => void,
  nap: (ms: number) => void = napSync): void {
  let saidAt = -Infinity;
  for (;;) {
    const jobs = liveState(governorDir(host.env, host.home), host.alive).jobs;
    const load = pressure(host).load + unseenLoad(jobs, host.now());
    const quiet = budgetOf(host, project).ceiling * QUIET_SHARE;
    if (load < quiet) return;
    if (host.now() - saidAt >= SAY_MS) {
      saidAt = host.now();
      say(`buildq: held: ${why}; load ${load.toFixed(1)}, a long run starts under ${quiet.toFixed(1)}. It starts by itself (run it in the background).`);
    }
    nap(LOOK_MS);
  }
}

/** The command run by `sh`, which writes what its children took (`times`) to `file` and keeps the command's exit status. */
export const timed = (command: readonly string[], file: string): string[] =>
  ['sh', '-c', 'out=$1; shift; "$@"; status=$?; times >"$out"; exit $status', 'sh', file, ...command];

/** The CPU seconds in `times` output: its second line, the children's user and system time. */
export function cpuSecondsOf(text: string): number {
  const children = text.trim().split('\n')[1] ?? '';
  return [...children.matchAll(/(\d+)m([\d.]+)s/g)].reduce((sum, [, m, s]) => sum + Number(m) * 60 + Number(s), 0);
}
