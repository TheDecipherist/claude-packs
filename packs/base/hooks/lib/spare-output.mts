// spare-output: what may go from inside a kept worktree without costing a build (KWB-650). A git-ignored scratch folder
// (out/scratch/, build/scratch/) may go whole; a folder or file inside a build folder may go when it holds no build product, as a
// test's output folder does. Never anything git tracks. Read by the delete guard, which refuses every other reach into the pool.
//   spared(path, tree, built, env)
import { lstatSync, readdirSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { gitRun } from './git-run.mts';
import type { Env } from './types.d.mts';

const SCRATCH = /^(out|build)\/scratch(\/|$)/;
const PRODUCT = /\.(o|obj|a|lib|so|dylib|dll|pch|gch|d|ninja)$|^(Makefile|CMakeCache\.txt|CMakeFiles|_deps|\.ninja_(log|deps))$/;

/** A compiler's or the build's own file, or a program it linked, anywhere at or under `path`; an unreadable folder counts as one. */
function holdsProduct(path: string): boolean {
  let stat;
  try { stat = lstatSync(path); } catch { return false; }
  if (PRODUCT.test(basename(path))) return true;
  if (stat.isFile()) return (stat.mode & 0o111) !== 0;
  if (!stat.isDirectory()) return false;
  try { return readdirSync(path).some((name) => holdsProduct(join(path, name))); } catch { return true; }
}

/** Whether git ignores the path and tracks nothing at or under it. */
function ignoredWhole(tree: string, rel: string, env: Env): boolean {
  const git = (args: string[]) => gitRun(args, { cwd: tree, env, timeoutMs: 10_000 });
  const tracked = git(['ls-files', '--', rel]);
  return tracked.ok && tracked.stdout === '' && git(['check-ignore', '-q', '--', rel]).ok;
}

/** `path`, `tree` and `built` are real paths. */
export function spared(path: string, tree: string, built: readonly string[], env: Env): boolean {
  const rel = relative(tree, path).split(sep).join('/');
  if (rel === '' || rel.startsWith('..')) return false;
  const inBuild = built.some((folder) => path.startsWith(`${folder}${sep}`));
  if (!SCRATCH.test(rel) && !(inBuild && !holdsProduct(path))) return false;
  return ignoredWhole(tree, rel, env);
}
