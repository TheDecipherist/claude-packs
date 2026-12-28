// disk: the project's agent worktrees and what their folders weigh (KWB-551). Read by time-guard, in an installed project, and by
// the kit's `worktree prune-builds`, so the two name a folder's size the same way. The environment is the caller's.
import { spawnSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Env } from './types.d.mts';

/** The project's agent worktrees (folders under .claude/worktrees that hold a .git). */
export function listWorktrees(projectRoot: string): string[] {
  const root = join(projectRoot, '.claude', 'worktrees');
  try {
    return readdirSync(root).sort().map((d) => join(root, d)).filter((d) => { try { statSync(join(d, '.git')); return true; } catch { return false; } });
  } catch { return []; }
}

/** Each path's size on disk in bytes, by one `du -sk`; a path it could not size is left out. Slow on a large tree: never in a hook's own call. */
export function folderSizes(paths: readonly string[], env: Env, timeoutMs = 300_000): Map<string, number> {
  const sizes = new Map<string, number>();
  if (!paths.length) return sizes;
  // du exits non-zero when one file is unreadable or gone mid-walk, and still prints the rest
  const r = spawnSync('du', ['-sk', ...paths], { encoding: 'utf8', env: { ...env }, timeout: timeoutMs, maxBuffer: 16 * 1024 * 1024 });
  for (const line of String(r.stdout ?? '').split('\n')) {
    const found = line.match(/^(\d+)\s+(.+)$/);
    if (found) sizes.set(found[2] ?? '', Number(found[1]) * 1024);
  }
  return sizes;
}

export const gigabytes = (bytes: number): string => `${(bytes / 1e9).toFixed(1)} GB`;
