// Whether a log gained lines in any of the project's checkouts since the turn began: what a script wrote shows in no tool call, so
// git and the file's own time say it (KWB-657).
import { closeSync, fstatSync, openSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { listWorktrees } from './disk.mts';
import { gitOut } from './git-run.mts';
import { parseJson } from './json.mts';
import { eachLineBack } from './lines-back.mts';
import { promptOfBytes } from './prompt-of.mts';
import type { Env } from './types.d.mts';

/** When the last prompt was made, in milliseconds since the epoch; null when the transcript does not say. */
export function turnStart(transcript: string): number | null {
  let fd: number;
  try { fd = openSync(transcript, 'r'); } catch { return null; }
  let at: number | null = null;
  try {
    eachLineBack(fd, fstatSync(fd).size, (line) => {
      if (promptOfBytes(line) === null) return false;
      const stamp = Date.parse(parseJson<{ timestamp?: string }>(line.toString('utf8'))?.timestamp ?? '');
      at = Number.isNaN(stamp) ? null : stamp;
      return true;
    });
  } finally {
    closeSync(fd);
  }
  return at;
}

const touched = (file: string, since: number): boolean => {
  try { return statSync(file).mtimeMs >= since; } catch { return false; }
};
// `git diff --numstat` and `git log --numstat` lines: added, removed, path
const adds = (out: string | null): boolean => (out ?? '').split('\n').some((l) => Number(l.split('\t')[0]) > 0);

/** True when one of `logs` holds lines added since `since` in the main checkout or a worktree: uncommitted, untracked or committed. */
export function addedSince(root: string, logs: readonly string[], since: number | null, env: Env): boolean {
  if (since === null) return false;
  return [root, ...listWorktrees(root)].some((dir) => logs.some((rel) => {
    if (!touched(resolve(dir, rel), since)) return false;   // git is asked only about a file written this turn
    const git = (args: string[]): string | null => gitOut(args, { cwd: dir, env });
    if (git(['ls-files', '--others', '--exclude-standard', '--', rel])) return true;
    return adds(git(['diff', '--numstat', 'HEAD', '--', rel]))
      || adds(git(['log', '--no-merges', `--since=@${Math.floor(since / 1000)}`, '--numstat', '--format=', '--', rel]));
  }));
}
