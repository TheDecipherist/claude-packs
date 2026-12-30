// reuse-pool: the build folders a project keeps (KWB-586: a disk cleanup deleted the objects of 24 idle worktrees as "pure cache",
// and every build after it started from nothing). Kept: the base worktree and the most recently built worktrees. Read by the
// guard (lib/delete-guard.mts), by `worktree prune-builds` and by the idle-worktree survey.
//   layout.json "guards": { "git": { "baseWorktree": "base" }, "disk": { "keepBuilt": 3, "warnGb": 150, "scratchDays": 7, "keep": [] } }
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { builtFolders } from './built.mts';
import { listWorktrees } from './disk.mts';
import { readLayout } from './layout.mts';

export const POOL = { base: 'base', keepBuilt: 3 } as const;

export interface PoolConfig { base: string; keepBuilt: number }

/** `guards.disk`: the build output, in all and in one folder, that is said as too much, the age past which `clean --apply` takes unnamed scratch, and the paths no cleanup takes. */
export function diskConfig(main: string): { warnGb: number; folderGb: number; scratchDays: number; keep: string[] } {
  const disk = (readLayout(main).guards ?? {})['disk'] as { warnGb?: unknown; folderGb?: unknown; scratchDays?: unknown; keep?: unknown } | undefined;
  const or = (value: unknown, otherwise: number): number => (typeof value === 'number' && value >= 0 ? value : otherwise);
  const keep = Array.isArray(disk?.keep) ? disk.keep.filter((k): k is string => typeof k === 'string') : [];
  return { warnGb: or(disk?.warnGb, 150), folderGb: or(disk?.folderGb, 10), scratchDays: or(disk?.scratchDays, 7), keep };
}

export function poolConfig(main: string): PoolConfig {
  const guards = readLayout(main).guards ?? {};
  const git = guards['git'] as { baseWorktree?: unknown } | undefined;
  const disk = guards['disk'] as { keepBuilt?: unknown } | undefined;
  return {
    base: typeof git?.baseWorktree === 'string' && /^[\w.-]+$/.test(git.baseWorktree) ? git.baseWorktree : POOL.base,
    keepBuilt: typeof disk?.keepBuilt === 'number' && disk.keepBuilt >= 0 ? disk.keepBuilt : POOL.keepBuilt,
  };
}

export const baseTree = (main: string): string => join(main, '.claude', 'worktrees', poolConfig(main).base);

export const builtAt = (folders: readonly string[]): number => Math.max(0, ...folders.flatMap((dir) => ['.ninja_log', 'build.ninja', 'Makefile']
  .map((f) => join(dir, f)).filter((f) => existsSync(f)).map((f) => statSync(f).mtimeMs)));

export interface Pooled { tree: string; built: string[]; at: number; kept: boolean }

/** Every worktree with a built folder, and the base, newest build first; `kept` marks the base and the newest `keepBuilt` others. */
export function reusePool(main: string): Pooled[] {
  const { keepBuilt } = poolConfig(main);
  const base = baseTree(main);
  let left = keepBuilt;
  return listWorktrees(main).map((tree) => { const built = builtFolders(tree); return { tree, built, at: builtAt(built) }; })
    .filter((w) => w.built.length > 0 || w.tree === base).sort((a, b) => b.at - a.at)
    .map((w) => ({ ...w, kept: w.tree === base || left-- > 0 }));
}
