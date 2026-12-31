// time-guard's selftest rows for KWB-547 and KWB-660: "unsaved" is the worktree's own git status, asked when the guard is about to
// say it, never a time the last look of the machine kept and never the age of a commit.
import { join } from 'node:path';
import { git, put, scratchProject } from './selftest.mts';
import { real } from './project.mts';
import type { RunOptions } from '../time-guard.mts';
import { takeLook } from './time-look.mts';
import { DEFAULTS } from './time-findings.mts';
import { placeOf, readLate, scanNow } from './time-state.mts';
import type { Place } from './time-state.mts';
import type { HookEvent, VerdictRow } from './types.d.mts';

type Call = (event: HookEvent, extra: Partial<RunOptions>) => string[];

/** A project with one agent worktree on a branch, pushed to a bare remote; `later` is 40 minutes from now, in seconds. */
function rig(): { place: Place; wt: string; later: number } {
  const dir = scratchProject();
  const bare = scratchProject();
  git(bare, 'init', '-q', '--bare');
  const wt = join(dir, '.claude/worktrees/w1');
  put(join(wt, 'a.txt'), 'one\n');
  git(wt, 'init', '-q', '-b', 'work/x');
  git(wt, 'add', 'a.txt');
  git(wt, 'commit', '-q', '-m', 'base');
  git(wt, 'remote', 'add', 'origin', bare);
  git(wt, 'push', '-q', '-u', 'origin', 'work/x');
  return { place: placeOf(dir, { ...process.env, TMPDIR: dir }), wt, later: Date.now() / 1000 + 40 * 60 };
}

export function unsavedRows(rows: VerdictRow[], call: Call): void {
  const look = (place: Place, wts: string[], now: number): void => { takeLook(place, { cfg: DEFAULTS, sessionPid: 0, worktrees: wts }, now); };
  // an agent that has written in the worktree long ago, judged by the look on disk (rows null: the hook's own way)
  const ask = (r: ReturnType<typeof rig>): string => call({ hook_event_name: 'PostToolUse', tool_name: 'Write', agent_id: 'a1', tool_input: { file_path: join(r.wt, 'a.txt') } }, {
    place: r.place, rows: null, now: r.later,
    state: { looked: r.later, checked: { [r.wt]: r.later }, firstIn: { [`a1 ${real(r.wt)}`]: r.later - 90 * 60 } },
  }).join(' ');
  const told = (label: string, said: string, want: boolean): void => { rows.push([label, /unsaved/.test(said), want]); };
  const change = (wt: string): void => { put(join(wt, 'a.txt'), 'two\n'); };
  const change2 = (wt: string): void => { put(join(wt, 'a.txt'), 'three\n'); };
  const commit = (wt: string): void => { git(wt, 'commit', '-q', '-a', '-m', 'two'); };

  const saved = rig();
  change(saved.wt);
  look(saved.place, [saved.wt], saved.later);
  told('KWB-547: a change unsaved for 40 min is told', ask(saved), true);
  commit(saved.wt);
  look(saved.place, [], saved.later);   // another agent's look: it makes the file new and keeps this worktree's old time
  told('KWB-547: a committed tree is quiet, whatever an older look kept', ask(saved), false);

  const waiting = rig();
  change(waiting.wt);
  commit(waiting.wt);
  look(waiting.place, [waiting.wt], waiting.later);
  told('KWB-660: a clean tree 40 min after its last commit is not named, pushed or not', ask(waiting), false);
  scanNow(waiting.place, waiting.later);
  rows.push(['KWB-660: nor does the scan of every worktree name it', (readLate(waiting.place)?.list ?? []).length, 0]);
  change2(waiting.wt);
  scanNow(waiting.place, waiting.later);
  rows.push(['KWB-660: and a dirty one is named', (readLate(waiting.place)?.list ?? []).join(' ').includes('w1'), true]);

  // the controller's list comes from a scan that ran before the commit
  const lead = rig();
  const late = { at: lead.later, list: ['w1 (45 min)'] };
  const scanned = (): string => call({ hook_event_name: 'PostToolUse', tool_name: 'Bash', tool_input: { command: 'ls' } },
    { place: lead.place, rows: [], now: lead.later, state: { scanned: lead.later }, late }).join(' ');
  told('KWB-547: the controller is not told of a worktree that is clean by now', scanned(), false);
  change(lead.wt);
  told('KWB-547: and is told of one still holding a change', scanned(), true);
}
