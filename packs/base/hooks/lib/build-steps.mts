// How big a build is before it starts, and how many jobs it is handed. KWB-582 (vsynthgt KF-1820): each running build is handed its
// share of the cores on its command line, so two builds never load the machine twice over. How big (KWB-438): a whole build waits for cores worth starting on, a rebuild of a file or two starts
// at once on what is free. Ninja says it itself (`ninja -n` lists the steps and runs none).
//   floorFor(args, folder, env) -> the fewest cores worth starting on: WHOLE_BUILD_CORES, 1, or 0 for no work (KWB-615)
//   isDryRun(args) -> whether ninja or make only says what it would do (KWB-692)
//   laneOf(args) -> 'build' for a compile or a link, else 'test' (KWB-662)
//   shareFor(cores, builds) -> one build's job count        withJobs(args, n) -> { command, jobs }: what runs, and its count
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capJobs } from './core-budget.mts';
import type { Env } from './types.d.mts';

/** The cores a whole build waits for. */
export const WHOLE_BUILD_CORES = 4;
/** The most steps a short build has: it starts at once (KWB-692). */
export const SHORT_STEPS = 4;
const ASK_MS = 20_000;

/** ninja's and make's flags whose value is the next word, so it is no target. */
const VALUED = new Set(['-C', '-f', '-j', '-k', '-l', '-d', '-w', '-t', '-o', '-W']);
const toolOf = (args: readonly string[]): string => (args[0] ?? '').split('/').pop() ?? '';

/** ninja or make asked only what it would do: it writes nothing, so it takes no cores and waits for none (KWB-692). */
export function isDryRun(args: readonly string[]): boolean {
  const tool = toolOf(args);
  if (tool === 'ninja') return args.includes('-n');
  return (tool === 'make' || tool === 'gmake') && ['-n', '--dry-run', '--just-print', '-q'].some((flag) => args.includes(flag));
}

/** The targets a build names: ninja's bare words, or what `cmake --build` names after --target or -t. */
function targetsOf(args: readonly string[]): string[] {
  if (toolOf(args) === 'ninja') {
    return args.slice(1).filter((word, i) => !word.startsWith('-') && !VALUED.has(args[i] ?? ''));
  }
  const at = args.findIndex((a) => a === '--target' || a === '-t');
  if (at < 0) return [];
  const rest = args.slice(at + 1);
  const end = rest.findIndex((a) => a.startsWith('-'));
  return end < 0 ? rest : rest.slice(0, end);
}

const COUNT_FILE = '.buildq-count.ninja';
/** CMake's edge that looks at the CONFIGURE_DEPENDS globs: it runs on every build, so a dry run always says a configure follows it. */
const GLOB_EDGE = /^build [^\n]*cmake\.verify_globs: VERIFY_GLOBS[^\n]*\n(?:[ \t][^\n]*\n)*/m;

const ninja = (folder: string, args: readonly string[], env: Env) =>
  spawnSync('ninja', ['-C', folder, ...args], { encoding: 'utf8', env, timeout: ASK_MS, maxBuffer: 1 << 28 });
const stepLines = (text: string): string[] => text.split('\n').filter((line) => /^\[\d+\/\d+\]/.test(line));

/** The dry run of a folder whose globs CMake checks on every build (KWB-615): the check is run here, then ninja is asked with its edge
 *  set aside, in a copy of build.ninja under another name (so ninja plans no regeneration of the copy). Null when a configure is due. */
function pastGlobs(folder: string, text: string, targets: readonly string[], env: Env): string | null {
  const check = join(folder, 'CMakeFiles', 'VerifyGlobs.cmake');
  if (spawnSync('cmake', ['-P', check], { cwd: folder, env, timeout: ASK_MS }).status !== 0) return null;
  const copy = join(folder, COUNT_FILE);
  try {
    writeFileSync(copy, text.replace(GLOB_EDGE, ''));
    const due = ninja(folder, ['-f', COUNT_FILE, '-n', 'build.ninja'], env);
    if (due.error || due.status !== 0 || stepLines(due.stdout).length > 0) return null;
    const asked = ninja(folder, ['-f', COUNT_FILE, '-n', ...targets], env);
    return asked.error || asked.status !== 0 ? null : asked.stdout;
  } finally {
    rmSync(copy, { force: true });
  }
}

/** How much the build in `folder` has to do: its steps that are not links (a link takes one core and follows the compiles), 0 when there
 *  is no work; null when ninja cannot say (no build.ninja, no ninja, a configure due first). */
export function stepsOf(args: readonly string[], folder: string, env: Env): number | null {
  const manifest = join(folder, 'build.ninja');
  if (!existsSync(manifest)) return null;
  const targets = targetsOf(args);
  const text = readFileSync(manifest, 'utf8');
  let said: string;
  if (GLOB_EDGE.test(text)) {
    const counted = pastGlobs(folder, text, targets, env);
    if (counted === null) return null;
    said = counted;
  } else {
    const r = ninja(folder, ['-n', ...targets], env);
    if (r.error || r.status !== 0 || r.stdout.includes('Re-running CMake')) return null;
    said = r.stdout;
  }
  const steps = stepLines(said);
  const work = steps.filter((line) => !/^\[\d+\/\d+\] Linking /.test(line)).length;
  return steps.length > 0 ? Math.max(1, work) : 0;
}

/** 0 cores for a dry run or a build with no work (it waits for none), 1 for one of at most SHORT_STEPS steps, for a configure and for a
 *  job that builds no folder; a build whose size nobody can say counts as a whole one. */
export function floorFor(args: readonly string[], folder: string | null, env: Env): number {
  const tool = toolOf(args);
  if (isDryRun(args)) return 0;
  if (folder === null || (tool === 'cmake' && !args.includes('--build'))) return 1;
  const steps = args.includes('--clean-first') ? null : stepsOf(args, folder, env);
  if (steps === 0) return 0;
  return steps !== null && steps <= SHORT_STEPS ? 1 : WHOLE_BUILD_CORES;
}

const TEST_TARGET = /^(?:test|check|ctest|RUN_TESTS)$/i;
/** The verbs under which a tool that also runs tests compiles only. */
const COMPILING: ReadonlyMap<string, readonly string[]> = new Map([['cargo', ['build', 'b']], ['swift', ['build']], ['go', ['build']]]);

/** Which lane a command runs in: a compile or a link (cmake --build or a configure, ninja, make, xcodebuild, msbuild, and cargo,
 *  swift or go building) is 'build'; everything else, a test target of those included, is 'test'. */
export function laneOf(args: readonly string[]): 'build' | 'test' {
  const [program = '', ...rest] = args[0]?.endsWith('nice') ? args.slice(args[1] === '-n' ? 3 : 1) : args;
  const tool = program.split('/').pop() ?? '';
  if (rest.some((word) => TEST_TARGET.test(word))) return 'test';
  if (tool === 'cmake') return rest.some((w) => w === '--build' || w === '--preset' || w.startsWith('-B')) ? 'build' : 'test';
  if (['ninja', 'make', 'gmake', 'xcodebuild', 'msbuild'].includes(tool)) return 'build';
  return COMPILING.get(tool)?.includes(rest[0] ?? '') ? 'build' : 'test';
}

/** (cores - 1) / the builds running, this one counted, at least 1: one core is left for everything else. */
export const shareFor = (cores: number, builds: number): number => Math.max(1, Math.floor((cores - 1) / Math.max(1, builds)));

const COUNT_FLAG = /^(?:-j|--jobs|--parallel)(?:=?(\d+))?$/;

/** The job counts a command names, after capping. */
const namedIn = (args: readonly string[]): number[] => args.flatMap((word, i) => {
  const found = COUNT_FLAG.exec(word);
  const n = found ? Number(found[1] ?? args[i + 1]) : NaN;
  return Number.isInteger(n) && n > 0 ? [n] : [];
});

/** The command with at most `most` jobs: a higher count cut, a bare -j or --parallel (every core) given a number, and `cmake --build`,
 *  make and ninja that name none handed `most`. A lower count the command names stays. `jobs`: the count it runs with. */
export function withJobs(args: readonly string[], most: number): { command: string[]; jobs: number } {
  const tool = (args[0] ?? '').split('/').pop() ?? '';
  const cmake = tool === 'cmake' && args.includes('--build');
  const make = tool === 'make' || tool === 'gmake';
  const filled = cmake || make || tool === 'ninja'
    ? args.flatMap((word, i) => (['-j', '--jobs', '--parallel'].includes(word) && !/^\d+$/.test(args[i + 1] ?? '') ? [word, String(most)] : [word]))
    : [...args];
  const command = capJobs(filled, most);
  const named = namedIn(command);
  if (named.length === 0 && make) command.splice(1, 0, `-j${most}`);
  if (named.length === 0 && cmake) {
    const dashes = command.indexOf('--');
    command.splice(dashes < 0 ? command.length : dashes, 0, '--parallel', String(most));
  }
  return { command, jobs: Math.min(most, ...named) };
}
