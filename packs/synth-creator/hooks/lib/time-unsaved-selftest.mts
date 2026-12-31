// time-guard's selftest rows for KWB-547: "unsaved" is the worktree's own git status and its branch against its remote, asked when
// the guard is about to say it, never a time the last look of the machine kept.
import { join } from 'node:path';
import { git, put, scratchProject } from './selftest.mts';
import { real } from './project.mts';
import type { RunOptions } from '../time-guard.mts';
import { takeLook } from './time-look.mts';
import { DEFAULTS } from './time-findings.mts';
import { placeOf } from './time-state.mts';
import type { Place } from './time-state.mts';
import type { HookEvent, VerdictRow } from './types.d.mts';

type Call = (event: HookEvent, extra: Partial<RunOptions>) => string[];

/** A project with one agent worktree on a branch, pushed to a bare remote; `later` is 40 minutes from now, in seconds. */
function rig(): { place: Place; wt: string; bare: string; later: number } {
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
  return { place: placeOf(dir, { ...process.env, TMPDIR: dir }), wt, bare, later: Date.now() / 1000 + 40 * 60 };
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
  const commit = (wt: string): void => { git(wt, 'commit', '-q', '-a', '-m', 'two'); };

  const saved = rig();
  change(saved.wt);
  look(saved.place, [saved.wt], saved.later);
  told('KWB-547: a change unsaved for 40 min is told', ask(saved), true);
  commit(saved.wt);
  told('KWB-547: committed and not pushed for 40 min is still told', ask(saved), true);
  git(saved.wt, 'push', '-q');
  look(saved.place, [], saved.later);   // another agent's look: it makes the file new and keeps this worktree's old time
  told('KWB-547: a clean, pushed tree is quiet, whatever an older look kept', ask(saved), false);

  const unpushed = rig();
  change(unpushed.wt);
  commit(unpushed.wt);
  look(unpushed.place, [unpushed.wt], unpushed.later);
  told('KWB-547: a clean tree with a commit its remote lacks is told', ask(unpushed), true);
  git(unpushed.wt, 'push', '-q', unpushed.bare, 'work/x');   // by URL: the tracking ref does not move
  look(unpushed.place, [unpushed.wt], unpushed.later);
  told('KWB-547: a commit pushed by URL is on the remote: quiet', ask(unpushed), false);

  // the controller's list comes from a scan that ran before the commit
  const lead = rig();
  const late = { at: lead.later, list: ['w1 (45 min)'] };
  const scanned = (): string => call({ hook_event_name: 'PostToolUse', tool_name: 'Bash', tool_input: { command: 'ls' } },
    { place: lead.place, rows: [], now: lead.later, state: { scanned: lead.later }, late }).join(' ');
  told('KWB-547: the controller is not told of a worktree that is clean and pushed by now', scanned(), false);
  change(lead.wt);
  told('KWB-547: and is told of one still holding a change', scanned(), true);
}
