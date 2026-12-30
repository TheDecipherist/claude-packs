// How big a build is before it starts, and how many jobs it is handed. KWB-582 (vsynthgt KF-1820): each running build is handed its
// share of the cores on its command line, so two builds never load the machine twice over. How big (KWB-438): a whole build waits for cores worth starting on, a rebuild of a file or two starts
// at once on what is free. Ninja says it itself (`ninja -n` lists the steps and runs none).
//   floorFor(args, folder, env) -> the fewest cores worth starting on: WHOLE_BUILD_CORES, or 1
//   shareFor(cores, builds) -> one build's job count        withJobs(args, n) -> { command, jobs }: what runs, and its count
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { capJobs } from './core-budget.mts';
import type { Env } from './types.d.mts';

/** The cores a whole build waits for. */
export const WHOLE_BUILD_CORES = 4;
const ASK_MS = 20_000;

/** The targets a `cmake --build` names after --target or -t. */
function targetsOf(args: readonly string[]): string[] {
  const at = args.findIndex((a) => a === '--target' || a === '-t');
  if (at < 0) return [];
  const rest = args.slice(at + 1);
  const end = rest.findIndex((a) => a.startsWith('-'));
  return end < 0 ? rest : rest.slice(0, end);
}

/** How many steps the build in `folder` would run, or null when ninja cannot say (no build.ninja, no ninja, a configure due first). */
function stepsOf(args: readonly string[], folder: string, env: Env): number | null {
  if (!existsSync(join(folder, 'build.ninja'))) return null;
  const r = spawnSync('ninja', ['-C', folder, '-n', ...targetsOf(args)], { encoding: 'utf8', env, timeout: ASK_MS, maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0 || r.stdout.includes('Re-running CMake')) return null;
  return r.stdout.split('\n').filter((line) => /^\[\d+\/\d+\]/.test(line)).length;
}

/** A build of fewer steps than WHOLE_BUILD_CORES starts on any core, as does a configure or a job that builds no folder; a build
 *  whose size nobody can say counts as a whole one. */
export function floorFor(args: readonly string[], folder: string | null, env: Env): number {
  const tool = (args[0] ?? '').split('/').pop() ?? '';
  if (folder === null || (tool === 'cmake' && !args.includes('--build'))) return 1;
  const steps = args.includes('--clean-first') ? null : stepsOf(tool === 'cmake' ? args : [], folder, env);
  return steps !== null && steps < WHOLE_BUILD_CORES ? 1 : WHOLE_BUILD_CORES;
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
