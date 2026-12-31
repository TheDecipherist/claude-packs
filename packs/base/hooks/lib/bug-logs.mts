// The project's bug log and workflow-bug log as every checkout holds them: an agent writes its entry in its own worktree, often by a
// script, so a hook that reads only its own checkout's tool calls asks again for what is already written (KWB-657, KWB-661).
//   logPaths(root) -> the two relative paths      bugEntries(root) -> the text of both, from the main checkout and each worktree
//   turnStart(transcript) -> ms | null            addedSince(root, since, env) -> a log gained lines since then
import { closeSync, fstatSync, openSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { listWorktrees } from './disk.mts';
import { readText } from './files.mts';
import { gitOut } from './git-run.mts';
import { parseJson } from './json.mts';
import { readLayout } from './layout.mts';
import { eachLineBack } from './lines-back.mts';
import { promptOfBytes } from './prompt-of.mts';
import type { Env } from './types.d.mts';

/** The log files the project keeps, as relative paths. */
export function logPaths(root: string): string[] {
  const files = readLayout(root).files ?? {};
  return [files['bugs'] ?? 'bugs.md', files['workflowBugs'] ?? 'workflow-bugs.md'];
}

const checkouts = (root: string): string[] => [root, ...listWorktrees(root)];

/** Every entry the project holds. `root` is the main checkout; its layout names the logs. */
export function bugEntries(root: string): string {
  const logs = logPaths(root);
  return checkouts(root).flatMap((dir) => logs.map((rel) => readText(resolve(dir, rel)) ?? '')).join('\n');
}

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

/** True when a log holds lines added since `since` in the main checkout or a worktree: uncommitted, untracked or committed. */
export function addedSince(root: string, since: number | null, env: Env): boolean {
  if (since === null) return false;
  const logs = logPaths(root);
  return checkouts(root).some((dir) => logs.some((rel) => {
    if (!touched(resolve(dir, rel), since)) return false;   // git is asked only about a file written this turn
    const git = (args: string[]): string | null => gitOut(args, { cwd: dir, env });
    if (git(['ls-files', '--others', '--exclude-standard', '--', rel])) return true;
    return adds(git(['diff', '--numstat', 'HEAD', '--', rel]))
      || adds(git(['log', '--no-merges', `--since=@${Math.floor(since / 1000)}`, '--numstat', '--format=', '--', rel]));
  }));
}
