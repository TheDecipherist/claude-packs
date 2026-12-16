// How big a build is before it starts (KWB-438): a whole build waits for cores worth starting on, a rebuild of a file or two starts
// at once on what is free. Ninja says it itself (`ninja -n` lists the steps and runs none).
//   floorFor(args, folder, env) -> the fewest cores worth starting on: WHOLE_BUILD_CORES, or 1
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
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
