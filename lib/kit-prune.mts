// worktree prune-builds (KWB-551): the CMake build trees of worktrees whose work has landed, listed and cleared. A synth's 26 landed
// worktrees kept about 60 GB of them, and nothing said so until the disk was full. A worktree is cleared only when all hold: it is a
// worktree of this repo under .claude/worktrees (never the main checkout), its HEAD is on origin/<trunk>, no tracked file is changed,
// and its branch is not one made and not yet worked on. In it, only folders under out/ and build/ holding a CMakeCache.txt go;
// build/evidence, every tracked file and any worktree nested there stay. A tree that is cleared is built again by the next build.
import { existsSync, lstatSync, readdirSync, rmSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { folderSizes, gigabytes, listWorktrees } from '../packs/base/hooks/lib/disk.mts';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';
import { isWorktreeOfProject, real } from '../packs/base/hooks/lib/project.mts';
import { freshRemoteRef } from '../packs/base/hooks/lib/remote-ref.mts';
import type { HeadsOptions } from '../packs/base/hooks/lib/remote-heads.mts';
import { trunkOf } from '../packs/base/hooks/lib/trunk.mts';
import type { Logger } from '../packs/base/hooks/lib/types.d.mts';

const ROOTS = ['out', 'build'] as const;
const KEPT = 'build/evidence';   // write-once proofs: never listed, never cleared
const DEPTH = 8;

const git = (cwd: string, args: readonly string[]) => gitRun([...args], { cwd, env: process.env, timeoutMs: 60_000 });

/** The CMake build trees under a worktree's out/ and build/: each folder holding CMakeCache.txt, not looked into further. Links are
 *  not followed (a build/ linked to the main checkout's is not this worktree's), and build/evidence is not looked into. */
export function buildTrees(worktree: string): string[] {
  const found: string[] = [];
  const walk = (dir: string, depth: number): void => {
    if (relative(worktree, dir) === KEPT) return;
    if (existsSync(join(dir, 'CMakeCache.txt'))) { found.push(dir); return; }
    if (depth >= DEPTH) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) if (entry.isDirectory()) walk(join(dir, entry.name), depth + 1);
  };
  for (const root of ROOTS) {
    const at = join(worktree, root);
    try { if (lstatSync(at).isDirectory()) walk(at, 0); } catch { /* not there, or unreadable */ }
  }
  return found.sort();
}

/** Why a worktree's build trees are kept, or null when its work has landed on `trunk` (origin/<branch>) and nothing is open in it. */
export function keptBecause(main: string, worktree: string, trunk: string): string | null {
  if (!isWorktreeOfProject(main, worktree) || !real(worktree).startsWith(`${real(main)}/.claude/worktrees/`)) return 'not a worktree of this project under .claude/worktrees';
  if (git(worktree, ['merge-base', '--is-ancestor', 'HEAD', trunk]).status !== 0) return `its HEAD is not on ${trunk}`;
  const status = git(worktree, ['--no-optional-locks', 'status', '--porcelain', '--untracked-files=no']);
  if (!status.ok || status.stdout.trim()) return 'it holds a change to a tracked file';
  const branch = git(worktree, ['symbolic-ref', '-q', '--short', 'HEAD']).stdout.trim();
  // a branch just made is on the trunk too: it is open, not landed, until its reflog holds work of its own
  if (branch && !git(worktree, ['reflog', 'show', '--format=%gs', branch]).stdout.split('\n').some((l) => /^(commit|cherry-pick|revert)\b/.test(l))) {
    return `its branch ${branch} has no commit of its own yet (open)`;
  }
  return null;
}

/** What inside a build tree stays: build/evidence, tracked files, and any worktree registered inside this one (paths from `worktree`). */
function staying(worktree: string): string[] {
  const tracked = git(worktree, ['ls-files', '-z', '--', ...ROOTS]);
  if (!tracked.ok) throw new Error(`git ls-files failed in ${worktree}: nothing cleared there`);
  const nested = git(worktree, ['worktree', 'list', '--porcelain']).stdout.split('\n').filter((l) => l.startsWith('worktree '))
    .map((l) => relative(real(worktree), real(l.slice('worktree '.length)))).filter((p) => !p.startsWith('..'));
  return [...tracked.stdout.split('\0'), ...nested, ...(existsSync(join(worktree, KEPT)) ? [KEPT] : [])].filter(Boolean);
}

/** Removes `at` but for what stays. Refuses any path that is not under the worktree's own out/ or build/. */
function clear(worktree: string, at: string, keep: readonly string[]): void {
  const rel = relative(worktree, at);
  if (!/^(out|build)(\/|$)/.test(rel)) throw new Error(`refused to remove "${at}": not under out/ or build/ of ${worktree}`);
  if (!keep.some((k) => k === rel || k.startsWith(`${rel}/`))) { rmSync(at, { recursive: true, force: true }); return; }
  if (keep.includes(rel)) return;
  for (const name of readdirSync(at)) clear(worktree, join(at, name), keep);
}

/** Lists, and without `dryRun` clears, the build trees of every landed worktree of the project whose main checkout is `main`. */
export function pruneBuilds(main: string, gitGuards: HeadsOptions, dryRun: boolean, log: Logger): number {
  const trunk = `origin/${trunkOf(main, process.env).name}`;
  const fresh = freshRemoteRef(main, process.env, trunk, gitGuards);
  if (git(main, ['rev-parse', '--verify', '-q', trunk]).status !== 0) throw new Error(`prune-builds: no ${trunk} here, so nothing can be shown to have landed`);
  if (fresh && 'error' in fresh) log(`warning: ${trunk} could not be checked against the remote (${fresh.error}); judged by the local ref`);
  let total = 0;
  let count = 0;
  for (const worktree of listWorktrees(main)) {
    const trees = buildTrees(worktree);
    if (!trees.length) continue;
    const why = keptBecause(main, worktree, trunk);
    if (why !== null) { log(`kept ${basename(worktree)}: ${why}`); continue; }
    const sizes = folderSizes(trees, process.env);
    const keep = staying(worktree);
    for (const tree of trees) {
      if (!dryRun) clear(worktree, tree, keep);
      const bytes = sizes.get(tree) ?? 0;
      total += bytes;
      count += 1;
      log(`${dryRun ? 'would clear' : 'cleared'} ${relative(main, tree)} (${gigabytes(bytes)})`);
    }
  }
  log(`${count} build tree(s) of landed worktrees, ${gigabytes(total)}${dryRun ? '; run without --dry-run to clear them' : ' cleared'}`);
  return 0;
}
