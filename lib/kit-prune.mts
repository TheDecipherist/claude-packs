// worktree prune-builds (KWB-551): the CMake build trees of worktrees whose work has landed, listed and cleared. A synth's 26 landed
// worktrees kept about 60 GB of them, and nothing said so until the disk was full. A worktree is cleared only when all hold: it is a
// worktree of this repo under .claude/worktrees (never the main checkout), its HEAD is on origin/<trunk>, no tracked file is changed,
// and its branch is not one made and not yet worked on. In it, only folders under out/ and build/ holding a CMakeCache.txt go;
// build/evidence, every tracked file, any worktree nested there and every kept cache (lib/kept-caches.mts, KWB-598) stay. A tree
// that is cleared is built again by the next build.
// The reuse pool is never cleared (KWB-586: the base worktree and the newest built ones; a new task builds in them), the oldest goes
// first, and while the shared compiler cache is nearly full nothing is cleared: what it does not hold is compiled from nothing.
import { existsSync, lstatSync, readdirSync, rmSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { ccacheFigures } from '../packs/base/hooks/lib/ccache.mts';
import type { CacheFigures } from '../packs/base/hooks/lib/ccache.mts';
import { folderSizes, gigabytes, listWorktrees } from '../packs/base/hooks/lib/disk.mts';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';
import { buildTrees, hasOwnCommit } from '../packs/base/hooks/lib/idle-worktree.mts';
import { poolConfig, reusePool } from '../packs/base/hooks/lib/reuse-pool.mts';
import { reaches, recordingsOf } from '../packs/base/hooks/lib/recordings.mts';
import { cacheFinder } from '../packs/base/hooks/lib/kept-caches.mts';
import type { Kept } from '../packs/base/hooks/lib/kept-caches.mts';
import { isWorktreeOfProject, real } from '../packs/base/hooks/lib/project.mts';
import { freshRemoteRef } from '../packs/base/hooks/lib/remote-ref.mts';
import type { HeadsOptions } from '../packs/base/hooks/lib/remote-heads.mts';
import { trunkOf } from '../packs/base/hooks/lib/trunk.mts';
import type { Logger } from '../packs/base/hooks/lib/types.d.mts';

const CACHE_FULL = 0.9;
const ROOTS = ['out', 'build'] as const;
const KEPT = 'build/evidence';   // write-once proofs: never listed, never cleared

const git = (cwd: string, args: readonly string[]) => gitRun([...args], { cwd, env: process.env, timeoutMs: 60_000 });

export { buildTrees };

/** Why a worktree's build trees are kept, or null when its work has landed on `trunk` (origin/<branch>) and nothing is open in it. */
export function keptBecause(main: string, worktree: string, trunk: string): string | null {
  if (!isWorktreeOfProject(main, worktree) || !real(worktree).startsWith(`${real(main)}/.claude/worktrees/`)) return 'not a worktree of this project under .claude/worktrees';
  if (git(worktree, ['merge-base', '--is-ancestor', 'HEAD', trunk]).status !== 0) return `its HEAD is not on ${trunk}`;
  const status = git(worktree, ['--no-optional-locks', 'status', '--porcelain', '--untracked-files=no']);
  if (!status.ok || status.stdout.trim()) return 'it holds a change to a tracked file';
  const branch = git(worktree, ['symbolic-ref', '-q', '--short', 'HEAD']).stdout.trim();
  // a branch just made is on the trunk too: it is open, not landed, until its reflog holds work of its own
  if (branch && !hasOwnCommit(worktree, process.env, branch)) {
    return `its branch ${branch} has no commit of its own yet (open)`;
  }
  return null;
}

/** What inside a build tree stays: build/evidence, tracked files, and any worktree registered inside this one (paths from `worktree`). */
export function staying(worktree: string, caches: readonly Kept[]): string[] {
  const tracked = git(worktree, ['ls-files', '-z', '--', ...ROOTS]);
  if (!tracked.ok) throw new Error(`git ls-files failed in ${worktree}: nothing cleared there`);
  const nested = git(worktree, ['worktree', 'list', '--porcelain']).stdout.split('\n').filter((l) => l.startsWith('worktree '))
    .map((l) => relative(real(worktree), real(l.slice('worktree '.length)))).filter((p) => !p.startsWith('..'));
  const kept = caches.map((c) => relative(worktree, c.path));
  return [...tracked.stdout.split('\0'), ...nested, ...kept, ...(existsSync(join(worktree, KEPT)) ? [KEPT] : [])].filter(Boolean);
}

/** Removes `at` but for what stays. Refuses any path that is not under the worktree's own out/ or build/. */
export function clear(worktree: string, at: string, keep: readonly string[]): void {
  const rel = relative(worktree, at);
  if (!/^(out|build)(\/|$)/.test(rel)) throw new Error(`refused to remove "${at}": not under out/ or build/ of ${worktree}`);
  if (keep.some((k) => rel === k || rel.startsWith(`${k}/`))) return;
  if (!keep.some((k) => k.startsWith(`${rel}/`))) { rmSync(at, { recursive: true, force: true }); return; }
  for (const name of readdirSync(at)) clear(worktree, join(at, name), keep);
}

/** Says each kept path of one checkout with its size and why it stays, and gives the sizes by path. */
export function saidKept(main: string, caches: readonly Kept[], log: Logger, timeoutMs?: number): Map<string, number> {
  const sizes = folderSizes(caches.map((c) => c.path), process.env, timeoutMs);
  for (const c of caches) log(`kept cache ${relative(main, c.path)} (${gigabytes(sizes.get(c.path) ?? 0)}): ${c.why}`);
  return sizes;
}

/** What of `folder`'s size stays because a kept path lies in it. */
export const keptIn = (folder: string, sizes: ReadonlyMap<string, number>): number =>
  [...sizes].reduce((sum, [path, bytes]) => sum + (path === folder || path.startsWith(`${folder}/`) ? bytes : 0), 0);

/** Lists, and without `dryRun` clears, the build trees of every landed worktree of the project whose main checkout is `main`. */
export function pruneBuilds(main: string, gitGuards: HeadsOptions, dryRun: boolean, log: Logger, force = false,
  cache: () => CacheFigures | null = () => ccacheFigures(process.env)): number {
  const figures = cache();
  if (figures && figures.max > 0 && figures.used >= figures.max * CACHE_FULL) {
    log(`the compiler cache is nearly full (${gigabytes(figures.used)} of ${gigabytes(figures.max)}): it does not hold what a cleared folder held. ` +
      `Raise it first (ccache -M ${Math.ceil((figures.max * 2) / 1e9)}G, the user's setting); --force clears anyway`);
    if (!dryRun && !force) return 1;
  }
  const trunk = `origin/${trunkOf(main, process.env).name}`;
  const fresh = freshRemoteRef(main, process.env, trunk, gitGuards);
  if (git(main, ['rev-parse', '--verify', '-q', trunk]).status !== 0) throw new Error(`prune-builds: no ${trunk} here, so nothing can be shown to have landed`);
  if (fresh && 'error' in fresh) log(`warning: ${trunk} could not be checked against the remote (${fresh.error}); judged by the local ref`);
  let total = 0;
  let count = 0;
  const pool = reusePool(main);
  const kept = new Set(pool.filter((w) => w.kept).map((w) => w.tree));
  log(`the reuse pool is kept: the base worktree and the ${poolConfig(main).keepBuilt} most recently built (layout.json guards.disk.keepBuilt)`);
  const oldestFirst = [...pool].reverse().map((w) => w.tree);
  const find = cacheFinder(main, process.env);
  saidKept(main, find(main), log);
  for (const worktree of [...oldestFirst, ...listWorktrees(main).filter((t) => !oldestFirst.includes(t))]) {
    const caches = find(worktree);
    const held = saidKept(main, caches, log);
    const trees = buildTrees(worktree);
    if (!trees.length) continue;
    const why = kept.has(worktree) ? 'it is in the reuse pool: the next task builds in it' : keptBecause(main, worktree, trunk);
    if (why !== null) { log(`kept ${basename(worktree)}: ${why}`); continue; }
    const sizes = folderSizes(trees, process.env);
    const recordings = recordingsOf(main, process.env['HOME']);
    const keep = staying(worktree, caches);
    for (const tree of trees) {
      if (reaches(tree, recordings)) { log(`kept ${relative(main, tree)}: it holds the recordings`); continue; }
      if (!dryRun) clear(worktree, tree, keep);
      const bytes = Math.max((sizes.get(tree) ?? 0) - keptIn(tree, held), 0);
      total += bytes;
      count += 1;
      log(`${dryRun ? 'would clear' : 'cleared'} ${relative(main, tree)} (${gigabytes(bytes)})`);
    }
  }
  log(`${count} build tree(s) of landed worktrees, ${gigabytes(total)}${dryRun ? '; run without --dry-run to clear them' : ' cleared'}`);
  return 0;
}
