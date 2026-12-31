// sweep-trees (KWB-640): the only thing build-sweep may remove. A folder of the build output is not a build: a project whose
// buildOutput was out/** lost the recorded captures in out/scratch with its builds. Whatever a layout says, only a build tree goes
// (a folder holding the files a build tool writes), and never one that holds scratch, evidence or a tracked file.
//   buildTreesIn(worktree, tops, globs, scratch) -> the trees that may go, as paths from the worktree
import { existsSync, readdirSync } from 'node:fs';
import type { Dirent } from 'node:fs';
import { join } from 'node:path';
import { gitRun } from './git-run.mts';
import { matchesAny } from './glob.mts';
import { reaches } from './recordings.mts';
import type { Env } from './types.d.mts';

/** What a build tool writes at the top of its tree (CMake, Ninja, cargo). */
const MARKS: readonly string[] = ['CMakeCache.txt', 'build.ninja', '.ninja_log', 'CACHEDIR.TAG'];
/** Folders nothing is ever removed from, by their name. */
const KEPT_NAMES: ReadonlySet<string> = new Set(['scratch', 'evidence']);
const DEPTH = 8;

const entriesOf = (dir: string): Dirent[] => { try { return readdirSync(dir, { withFileTypes: true }); } catch { return []; } };
const isBuildTree = (dir: string): boolean => MARKS.some((mark) => existsSync(join(dir, mark)));

/** Whether a folder, or anything under it, is one that stays: the project's scratch folder, or a folder of a kept name. */
function holdsKept(dir: string, rel: string, scratch: string, depth = 0): boolean {
  return entriesOf(dir).some((e) => {
    if (!e.isDirectory()) return false;
    const at = `${rel}/${e.name}`;
    return KEPT_NAMES.has(e.name) || at === scratch || (depth < DEPTH && holdsKept(join(dir, e.name), at, scratch, depth + 1));
  });
}

/** git's word on tracked files under `rel`; a folder git cannot be asked about is taken to hold none only where there is no repo. */
function holdsTracked(worktree: string, rel: string, env: Env): boolean {
  if (!existsSync(join(worktree, '.git'))) return false;
  const listed = gitRun(['ls-files', '--', rel], { cwd: worktree, env, timeoutMs: 30_000 });
  return !listed.ok || listed.stdout.trim() !== '';
}

/** The build trees under the worktree's build folders (`tops`), inside what `globs` (layout.json buildOutput) covers. Links are
 *  never followed, and a tree that holds something that stays is left whole. */
export function buildTreesIn(worktree: string, tops: readonly string[], globs: readonly string[], scratch: string, env: Env,
  recordings: string | null = null): string[] {
  const found: string[] = [];
  const walk = (rel: string, depth: number): void => {
    if (rel === scratch || KEPT_NAMES.has(rel.split('/').pop() ?? '')) return;
    const dir = join(worktree, rel);
    // never a folder that holds the recordings, or lies in them, whatever the layout calls build output (KWB-641)
    if (isBuildTree(dir) && reaches(dir, recordings)) return;
    if (isBuildTree(dir)) {
      if (matchesAny(`${rel}/x`, [...globs]) && !holdsKept(dir, rel, scratch) && !holdsTracked(worktree, rel, env)) found.push(rel);
      return;
    }
    if (depth >= DEPTH) return;
    for (const e of entriesOf(dir)) if (e.isDirectory()) walk(`${rel}/${e.name}`, depth + 1);
  };
  for (const top of tops) walk(top, 0);
  return found.sort();
}
