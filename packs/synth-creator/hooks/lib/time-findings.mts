// time-guard's findings: what a table of the machine's processes says is slow, and which command only looks. Pure: no process,
// no file, no clock (the hook reads them and hands them in).
//   machineFindings(rows, own, cfg) -> [[key, message]]   a panel export, headless Chromes and, among the processes this session
//     started (own-processes.mts, KWB-87), a build, a ctest run, a probe and a wait loop that has run too long
//   readOnlyCommand(cmd) -> true when every part of the command only looks (a `cd` first is only where)
import type { GitGuards } from './remote-heads.mts';
import { blankQuotes, cutHeredocs, simpleCommands } from './shell-lex.mts';

/** One process: its pid, its age in seconds and its command line. */
export type Row = readonly [pid: number, age: number, cmd: string];
/** A finding: the key it is said once under, and what it says. */
export type Finding = readonly [key: string, message: string];

/** Project values: .claude/layout.json "guards": { "time": { "probePattern", "saveCommand", "agentsCommit" } }. `agentsCommit`
 *  false: the project's agents never commit (their lead does), so an agent is told to hand its unsaved work over (KWB-319). */
export interface TimeCfg {
  probePattern: string; saveCommand: string; agentsCommit?: boolean;
  /** Worktree names (globs) the controller is never told of: ones the project's prompt says to leave alone (KWB-365). */
  ignoreWorktrees?: readonly string[];
  /** guards.git: how a worktree's branch is judged against its remote (KWB-547). */
  git?: GitGuards;
  /** guards.disk.floorGb: the free space under which the disk is warned of (lib/time-disk.mts). */
  diskFloorGb?: number;
}

export const DEFAULTS: TimeCfg = {
  probePattern: '\\S*/\\w*(?:Probe|_probe)\\b', // the probe binary itself, never a shell that names one
  saveCommand: 'git add <paths> && git commit -m "<note>" -- <paths>',
};

/** The limits, in minutes unless the name says otherwise. */
export const LIMITS = {
  slowCall: 5, exportMin: 5, chromeMax: 6, chromeMin: 5, build: 30, ctest: 45, probe: 20,
  quiet: 60, save: 30, scan: 15, lateRepeat: 240, waitLoop: 60, repeat: 10, lookEveryS: 60,
} as const;

const mins = (s: number): number => s / 60;

// rows: [pid, age in s, command]; own: the pids this session started, or null when that cannot be known (then every process)
export function machineFindings(rows: readonly Row[], own: ReadonlySet<number> | null, cfg: TimeCfg): Finding[] {
  const f: Finding[] = [];
  const headless = rows.filter((r) => /Google Chrome(?: for Testing)?(?:\.app\/Contents\/MacOS\/\S+)?\s.*--headless/.test(r[2]) && !r[2].includes('Helper'));
  if (headless.length > LIMITS.chromeMax) {
    f.push(['chrome-count', `${headless.length} headless Chromes are running at once (more than ${LIMITS.chromeMax}): something is starting one per picture again. ` +
      'Find it (ps -axo pid,etime,command | grep -- --headless) and stop it; Chrome is started only by kit/synthpanel-creator/src/onechrome.js, for a whole batch']);
  }
  for (const [pid, age] of headless) {
    if (mins(age) > LIMITS.chromeMin) f.push([`chrome-old-${pid}`, `a headless Chrome (pid ${pid}) has run ${mins(age).toFixed(0)} min: it is stuck or leaked. Find who started it and why it never finished; stop it by its pid`]);
  }
  const probe = new RegExp(`^(?:${cfg.probePattern})`);
  for (const [pid, age, cmd] of rows) {
    const m = mins(age).toFixed(0);
    if (/node \S*synthpanel\S*\.js export-native/.test(cmd) && mins(age) > LIMITS.exportMin) {
      f.push([`export-${pid}`, `a panel export (pid ${pid}) has run ${m} min; one takes seconds since B-382 (one Chrome, a cache of every picture). It is stuck: find why before waiting longer`]);
    } else if (own && !own.has(pid)) {
      continue; // another session's build, test run, probe or loop (KWB-87)
    } else if (/^\S*ctest\b/.test(cmd) && mins(age) > LIMITS.ctest) {
      f.push([`ctest-${pid}`, `a ctest run (pid ${pid}) has run ${m} min (more than ${LIMITS.ctest}): find the slow test (ctest prints each as it ends) instead of waiting for all of them`]);
    } else if (/^\S*(?:cmake\s+--build|\/make|make|ninja)\b/.test(cmd) && mins(age) > LIMITS.build) { // the build itself, not a shell naming it
      f.push([`build-${pid}`, `a build (pid ${pid}) has run ${m} min (more than ${LIMITS.build}): look at the load (uptime) and what else is building`]);
    } else if (probe.test(cmd) && mins(age) > LIMITS.probe) {
      f.push([`probe-${pid}`, `a probe (pid ${pid}: ${(cmd.split(/\s+/)[0] ?? '').split('/').pop() ?? ''}) has run ${m} min (more than ${LIMITS.probe}): every probe has a time limit; find what it is waiting on`]);
    } else if (/\buntil\b.*;\s*do\s+sleep\b/.test(cmd) && mins(age) > LIMITS.waitLoop) {
      f.push([`waitloop-${pid}`, `a wait loop (pid ${pid}) has run ${m} min: whatever it waits for is finished or dead. Stop it (kill ${pid}); wait on a background command's own notification instead of a loop`]);
    }
  }
  return f;
}

// A command that only looks: every segment starts with a read-only program (a `cd` first is only where), no redirect.
const LOOKS: ReadonlySet<string> = new Set(['ls', 'cat', 'head', 'tail', 'grep', 'rg', 'find', 'wc', 'stat', 'pwd', 'echo', 'file', 'diff', 'du', 'tree', 'sort', 'cut', 'awk', 'ps', 'uptime', 'cmp', 'shasum', 'jq', 'which', 'uniq',
  'basename', 'dirname', 'realpath', 'readlink', 'printf', 'true', 'false', 'test', '[', 'read', 'tr', 'nl', 'column', 'comm']);
const GIT_LOOKS: ReadonlySet<string> = new Set(['status', 'log', 'diff', 'show', 'branch', 'rev-parse', 'ls-files', 'ls-remote', 'worktree', 'remote', 'blame',
  'rev-list', 'describe', 'cat-file', 'for-each-ref', 'ls-tree', 'merge-base', 'show-ref', 'shortlog', 'grep']);

// A shell's own words before a command, the lines that run nothing, and an assignment (KWB-656).
const LEADS: ReadonlySet<string> = new Set(['do', 'then', 'else', 'elif', 'if', 'while', 'until', '!', '{']);
const RUNS_NOTHING: ReadonlySet<string> = new Set(['cd', 'for', 'done', 'fi', 'continue', 'break', '}']);
const ASSIGNS = /^\w+\+?=/;
const XARGS_VALUES = /^-[EIPLdns]$/;

/** The words of the program a command runs: past the shell's words, assignments, `timeout N` and `xargs`; none when it runs none. */
function programOf(words: readonly string[]): readonly string[] {
  let i = 0;
  while (LEADS.has(words[i] ?? '') || ASSIGNS.test(words[i] ?? '')) i += 1;
  const w = words.slice(i);
  if (RUNS_NOTHING.has(w[0] ?? '')) return [];
  if (w[0] === 'timeout') return programOf(w.slice(w.findIndex((a, k) => k > 0 && !a.startsWith('-')) + 1));
  if (w[0] !== 'xargs') return w;
  let k = 1;
  while (w[k]?.startsWith('-')) k += XARGS_VALUES.test(w[k] ?? '') ? 2 : 1;
  const run = programOf(w.slice(k));
  return run.length ? run : ['echo'];
}

/** The looks that depend on their arguments (KWB-654): a reflog that is shown, a sed that edits no file, the governor's answer. */
function looksWith(w: readonly string[], subcommand: string): boolean {
  if (w[0] === 'git' && subcommand === 'reflog') return !w.some((a) => a === 'expire' || a === 'delete' || a === 'drop');
  if (w[0] === 'date') return !w.some((a) => /^(?:-s|--set)/.test(a));
  if (w[0] === 'sed') return !w.some((a) => /^(?:-[a-zA-Z]*i|--in-place)/.test(a));
  return w[0] === 'node' && /(?:^|\/)load\.mjs$/.test(w[1] ?? '') && w[2] === 'ask';
}

// Read with the shell's own quoting (KWB-316: `grep -n 'A\|B'` was split at its quoted pipe, and the look counted as a write).
export function readOnlyCommand(cmd: string): boolean {
  const body = blankQuotes(cutHeredocs(cmd).text);
  if (/(?:^|[^-=])>|\btee\b|\$\(|`/.test(body.replace(/2>&1|>\s*\/dev\/null/g, ''))) return false;
  const commands = simpleCommands(cmd).map(programOf).filter((w) => w.length > 0);
  return commands.length > 0 && commands.every((w) => {
    const subcommand = w.find((a, i) => i && !a.startsWith('-') && w[i - 1] !== '-C') ?? '';
    return LOOKS.has(w[0] ?? '') || (w[0] === 'git' && GIT_LOOKS.has(subcommand)) || looksWith(w, subcommand);
  });
}
