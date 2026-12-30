// What an install wrote, said as the command that commits it (KWB-587, vsynthgt KF-1830: `update` added seven files and printed
// no list, so only the tracked changes were staged, and the trunk held hooks importing files it lacked). Git is asked what
// differs before and after, so every route a file is written by is in it; a kit file an earlier run left untracked is too.
//   writeState(dir)                 what git says differs now: path -> a hash of the content
//   writtenSince(dir, before)       the paths this run wrote, changed or removed, and the kit files still untracked
//   listing(dir, work, log)         `work`, then the `git add` of those paths as the last lines said
import { lstatSync, readlinkSync } from 'node:fs';
import { join } from 'node:path';
import { slash } from '../packs/base/hooks/lib/files.mts';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';
import { sha256 } from '../packs/base/hooks/lib/hash.mts';
import type { Logger } from '../packs/base/hooks/lib/types.d.mts';
import { LOCK, hashFile, readLock } from './manifest.mts';

const BESIDE = '.pack-new';   // a copy to read beside a kept file, never one to commit
const WORKTREE = /^\.claude\/worktrees\//;   // a checkout of its own, never a file of this one
const OWN = ['CLAUDE.md', '.gitignore', 'package.json', '.claude/settings.json', '.claude/layout.json', `.claude/${LOCK}`];

interface Entry { hash: string; untracked: boolean }

function contentOf(path: string): string {
  try {
    const at = lstatSync(path);
    if (at.isSymbolicLink()) return `link ${readlinkSync(path)}`;
    return at.isFile() ? hashFile(path) : 'folder';
  } catch { return 'gone'; }
}

/** Every path of the project git says differs from HEAD (new ones included), relative to `dir`; null where `dir` is in no repo. */
export function writeState(dir: string): Map<string, Entry> | null {
  const git = (args: readonly string[]) => gitRun([...args], { cwd: dir, env: process.env, timeoutMs: 60_000 });
  const prefix = git(['rev-parse', '--show-prefix']);
  const status = git(['--no-optional-locks', 'status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames', '--', '.']);
  if (!prefix.ok || !status.ok) return null;
  const found = new Map<string, Entry>();
  for (const line of status.stdout.split('\0').filter(Boolean)) {
    const path = line.slice(3).slice(prefix.stdout.trim().length);
    if (WORKTREE.test(path) || path.endsWith('/')) continue;
    found.set(path, { hash: `${line.slice(0, 2)} ${sha256(contentOf(join(dir, path)))}`, untracked: line.startsWith('??') });
  }
  return found;
}

/** What differs since `before`, plus any file of the kit's own still untracked, sorted; the .pack-new copies apart. */
export function writtenSince(dir: string, before: ReadonlyMap<string, Entry>): { paths: string[]; beside: string[] } {
  const after = writeState(dir) ?? new Map<string, Entry>();
  const kits = new Set([...Object.keys(readLock(join(dir, '.claude')).files).map(slash), ...OWN]);
  const changed = [...after].filter(([path, now]) => before.get(path)?.hash !== now.hash || (now.untracked && kits.has(path))).map(([path]) => path).sort();
  return { paths: changed.filter((p) => !p.endsWith(BESIDE)), beside: changed.filter((p) => p.endsWith(BESIDE)) };
}

const quoted = (path: string): string => (/^[\w./@+-]+$/.test(path) ? path : `'${path.replaceAll("'", "'\\''")}'`);

export const addCommand = (paths: readonly string[]): string => `git add -- ${paths.map(quoted).join(' ')}`;

/** Runs an install and ends by saying what to commit, also when it failed part way: what it had written is still there. */
export async function listing(dir: string, work: () => number | Promise<number>, log: Logger = console.log): Promise<number> {
  const before = writeState(dir);
  try {
    return await work();
  } finally {
    if (before !== null) {
      const { paths, beside } = writtenSince(dir, before);
      if (beside.length) log(`Kept yours, the kit's version beside it (read, then delete; not in the list): ${beside.join(', ')}`);
      if (paths.length) log(`To commit what this run wrote, new files included (${paths.length}), in ${dir}:\n  ${addCommand(paths)}`);
    }
  }
}
