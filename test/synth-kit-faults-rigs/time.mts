// Rigs for the time slice's corpus cases: the unsaved clock read on a worktree whose uncommitted file kept an old mtime.
import { utimesSync } from 'node:fs';
import { join } from 'node:path';
import { put } from '../../packs/base/hooks/lib/files.mts';
import { git } from '../fixtures/installs.mts';
import { moduleIn } from '../synth-kit-faults-drivers.mts';

const MINUTE_S = 60;
type UnsavedMin = (wt: string, now: number, env: NodeJS.ProcessEnv, untrackedSince?: number) => number | null;

/** A worktree committed now, then a file copied into it that keeps its source's mtime of `copiedAgoMin` minutes ago (as a kit
 *  update's copy does): the minutes the unsaved clock of the project's installed time-guard gives that worktree. */
export async function unsavedAfterCopy(dir: string, copiedAgoMin: number): Promise<number | null> {
  const lib: { unsavedMin: UnsavedMin } = await import(moduleIn(dir, 'packs/synth-creator/hooks/lib/time-state.mts'));
  const wt = join(dir, 'wt');
  put(join(wt, 'a.txt'), 'one\n');
  git(wt, 'init', '-q', '-b', 'main');
  git(wt, 'add', 'a.txt');
  git(wt, 'commit', '-q', '-m', 'base');
  const copied = join(wt, '.claude/rules/copied.md');
  put(copied, '# a rule a kit update copied in\n');
  const now = Date.now() / 1000;
  const then = now - copiedAgoMin * MINUTE_S;
  utimesSync(copied, then, then);
  const min = lib.unsavedMin(wt, now, process.env, 0);
  return min === null ? null : Math.max(0, Math.round(min));   // whole minutes: a ctime a hair after `now` reads as 0, not -0.00002
}
