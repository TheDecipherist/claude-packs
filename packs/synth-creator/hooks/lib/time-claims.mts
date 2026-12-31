// time-guard's step 3: each agent's own worktree. Where a call works is where it writes or runs (a file tool's file; a command's
// leading `cd`, else its cwd), never a path it only names: an argument, a `-D` option holding another worktree's sources, an
// environment value (KWB-314). A worktree is its absolute path, never its folder's name: another repository's worktree of the same
// name is another worktree (KWB-652). Only a write claims a worktree, and a claim ends with its agent: its finish in the kit's agent
// ledger, the agent-cap state, or CLAIM_LAPSE_MIN quiet (KWB-315). The clocks are the agent's own: quiet counts from its first
// call in that worktree, a look older than a minute is asked again before it speaks (KWB-316), and an agent of a project whose
// agents never commit is told to hand its work over (KWB-319).
import { gitOut } from './git-run.mts';
import { real } from './project.mts';
import { writesOf } from './writes.mts';
import { minutesSince } from './time-look.mts';
import type { MachineSnapshot } from './time-look.mts';
import { LIMITS, readOnlyCommand } from './time-findings.mts';
import type { TimeCfg } from './time-findings.mts';
import { agentFinished, agentRunning, lastCommitMin, unsavedNow } from './time-state.mts';
import type { GuardState, Place } from './time-state.mts';
import type { Env, HookEvent } from './types.d.mts';

export const CLAIM_LAPSE_MIN = 15;
const WORKTREE = /(\/[^\s'"]*?\/\.claude\/worktrees\/([\w.-]+))/;
const FILE_WRITES: ReadonlySet<string> = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);

/** A worktree a call works in: its path, its name, and whether the call writes there. */
export interface Work { path: string; name: string; writes: boolean }

const worktreeAt = (path: string): { path: string; name: string } | null => {
  const m = WORKTREE.exec(`${path}/`);
  return m ? { path: m[1] ?? '', name: m[2] ?? '' } : null;
};

/** The worktree this call works in, or null: a file tool's file (a Read only looks), else the worktree its writes land in (`writesOf`: a
 *  redirect, a `cp`, an inline program), else a leading `cd` into one for a command that is not a look. The session's starting folder
 *  (the cwd) only says where a call looks: an agent that writes in another worktree is not working in the folder its session began in (KWB-461). */
export function workOf(event: HookEvent, base: string, env: Env): Work | null {
  const input = event.tool_input ?? {};
  const tool = event.tool_name ?? '';
  if (FILE_WRITES.has(tool) || tool === 'Read') {
    const at = worktreeAt(String(input.file_path ?? input.notebook_path ?? ''));
    return at ? { ...at, writes: tool !== 'Read' } : null;
  }
  if (typeof input.command !== 'string') return null;   // a command is judged as one whatever the tool calls it, as before
  const command = input.command;
  for (const w of writesOf(event, String(event.cwd ?? base), env)) {
    const at = worktreeAt(w.path);
    if (at) return { ...at, writes: true };
  }
  const lead = /^\s*cd\s+["']?([^\s'";&|]+)/.exec(command)?.[1];
  const led = lead ? worktreeAt(lead) : null;
  if (led) return { ...led, writes: !readOnlyCommand(command) };
  const at = worktreeAt(String(event.cwd ?? ''));
  return at ? { ...at, writes: false } : null;
}

/** KWB-450: a brief the lead gives an agent may carry a line `shared worktree: <path or name>`: the lead put several agents in that one
 *  worktree on purpose (each owns only its files and commits by name), so the guard does not call it used by another agent. Read from the
 *  Agent call's prompt; without the line the claim check says what it always said. */
export function declareShared(event: HookEvent, st: GuardState, now: number, place: Pick<Place, 'projectRoot' | 'env'>): void {
  if (event.tool_name !== 'Agent' && event.tool_name !== 'Task') return;
  const prompt = event.tool_input?.prompt;
  if (typeof prompt !== 'string') return;
  for (const m of prompt.matchAll(/^[ \t>*-]*shared worktree:[ \t]*`?([^\s`]+)/gim)) {
    const given = (m[1] ?? '').replace(/^~(?=\/)/, place.env['HOME'] ?? '~');
    const absolute = given.startsWith('/') ? worktreeAt(given)?.path : undefined;
    // a name or a relative path means this project's worktree
    const name = /worktrees\/([\w.-]+)/.exec(given)?.[1] ?? /^([\w.-]+)\/?$/.exec(given)?.[1];
    const path = absolute ?? (name ? `${real(place.projectRoot)}/.claude/worktrees/${name}` : undefined);
    if (path) (st.shared ??= {})[real(path)] = now;
  }
}

/** What step 3 needs from the call: the guard's memory, where it runs, its settings, the time, and the look (null in a selftest). */
export interface StepContext {
  st: GuardState; place: Place; cfg: TimeCfg; now: number;
  /** A selftest's commit age (the hook's own call has none and asks the look). */
  commitMin: number | null | ((wt: string) => number | null);
  look: MachineSnapshot | null;
  /** true when the guard runs on the look of the machine (the hook), false in a selftest given its own table. */
  real: boolean;
  sayOnce: (key: string, msg: string) => string | null;
}

/** A session's agents end with it: the claimant's last call was made in another session than this call's (both known). */
function sessionGone(prev: string, session: string | undefined, c: StepContext): boolean {
  const was = c.st.session?.[prev];
  return was !== undefined && session !== undefined && was !== session;
}

function claimEnded(prev: string, session: string | undefined, c: StepContext): boolean {
  const quiet = c.now - (c.st.seen?.[prev] ?? 0) > CLAIM_LAPSE_MIN * 60;
  return quiet || sessionGone(prev, session, c) || !agentRunning(prev, c.place.env) || agentFinished(prev, c.place.projectRoot, c.st.seen?.[prev] ?? 0);
}

/** The repo's trunk, for the advice to start a worktree from: the branch its main checkout is on (work/2.0.0-release, not `main`, in the kit's repo), else `main`. */
export const trunkOf = (c: Pick<StepContext, 'place'>): string => gitOut(['symbolic-ref', '--short', 'HEAD'], { cwd: c.place.projectRoot, env: c.place.env })?.trim() || 'main';

/** The agent's worktree after this call, claimed if it wrote there; a finding when another live agent works in it. */
function claim(who: string, session: string | undefined, work: Work, c: StepContext, said: string[]): string | null {
  const st = c.st;
  const at = real(work.path);
  ((st.firstIn ??= {})[`${who} ${at}`] ??= c.now);
  const owner = (st.owner ??= {});
  let prev = owner[at];
  if (prev && prev !== who && claimEnded(prev, session, c)) prev = undefined;
  if (work.writes && prev && prev !== who && !st.shared?.[at]) {
    const s = c.sayOnce(`shared-${at}`, `the worktree ${work.path} is already used by another agent (${prev}). Each agent works only in its own: ` +
      `make yours (git worktree add --detach .claude/worktrees/<yours> ${trunkOf(c)}) and move your files there`);
    if (s) said.push(s);
    return null;
  }
  if (work.writes) {
    owner[at] = who;
    (st.wt ??= {})[who] = work.path;
    ((st.wrote ??= {})[who] ??= {})[work.path] = true;
  }
  return owner[at] === who ? work.path : null;
}

/** The commit and unsaved ages of the agent's worktree, in minutes, from the look (asked of git again before anything is said) or the selftest's. */
function clocks(mine: string, since: number | undefined, sinceMin: number, c: StepContext): { unsaved: number | null; commit: number | null } {
  const cm = c.commitMin;
  if (!c.real) {
    const given = typeof cm === 'function' ? cm(mine) : cm ?? lastCommitMin(mine, c.now, c.place.env);
    return { unsaved: null, commit: given === null ? null : Math.min(given, sinceMin) };
  }
  let unsaved = minutesSince(c.look?.unsaved[mine], c.now);
  let commit = minutesSince(c.look?.commit[mine], c.now);
  // the look only says what to ask about: before anything is said git is asked now, however young the look is, since a look of another
  // worktree renews its age and a commit or a push may be seconds old (KWB-316, KWB-547); not while the finding is held back anyway
  const due = (key: string): boolean => c.now - (c.st.told?.[key] ?? 0) >= LIMITS.repeat * 60;
  if (unsaved !== null && unsaved > LIMITS.save && due(`unsaved-${mine}`)) unsaved = unsavedNow(mine, c.now, c.place.env, { since, sinceMin, git: c.cfg.git });
  if (commit !== null && commit > LIMITS.quiet && due(`quiet-${mine}`)) commit = lastCommitMin(mine, c.now, c.place.env);
  return { unsaved, commit: commit === null ? null : Math.min(commit, sinceMin) };
}

/** Step 3 for one call: what is said, and the worktree whose git the next look should read (null when none is due). */
export function worktreeStep(event: HookEvent, c: StepContext): { said: string[]; ask: string | null; since?: number } {
  const who = event.agent_id ?? 'main';
  const said: string[] = [];
  if (who === 'main') return { said, ask: null };
  const session = event.session_id;
  (c.st.seen ??= {})[who] = c.now;   // when each agent last ran anything: a finished agent's claim lapses
  const work = workOf(event, c.place.projectRoot, c.place.env);
  let mine = work ? claim(who, session, work, c, said) : c.st.wt?.[who] ?? null;
  if (session !== undefined) (c.st.session ??= {})[who] = session;
  if (mine && !c.st.wrote?.[who]?.[mine]) mine = null;   // a worktree the agent has only looked at says nothing
  if (!mine) return { said, ask: null };
  const st = c.st;
  let ask: string | null = null;
  if (c.real && c.now - (st.checked?.[mine] ?? 0) >= LIMITS.lookEveryS) { (st.checked ??= {})[mine] = c.now; ask = mine; }
  const name = mine.split('/').pop() ?? '';
  const since = st.firstIn?.[`${who} ${real(mine)}`];
  if (c.real && !c.look) return { said, ask, since };
  const sinceMin = (c.now - (since ?? c.now)) / 60;
  const { unsaved, commit } = clocks(mine, since, sinceMin, c);
  const hand = c.cfg.agentsCommit === false;
  if (unsaved !== null && unsaved > LIMITS.save) {
    const what = hand ? 'This project\'s agents never commit: tell your lead what is ready, so it is saved' : `Save it now: ${c.cfg.saveCommand}`;
    const s = c.sayOnce(`unsaved-${mine}`, `your worktree (${name}) holds work unsaved for ${unsaved.toFixed(0)} min (more than ${LIMITS.save}). ` + what);
    if (s) said.push(s);
  } else if (commit !== null && commit > LIMITS.quiet) {
    const moved = hand ? 'tell your lead' : 'save it';
    const s = c.sayOnce(`quiet-${mine}`, `your worktree's last commit was ${commit.toFixed(0)} min ago (more than ${LIMITS.quiet}). ` +
      `If you are waiting on something slow, find why it is slow; if the work moved, ${moved}`);
    if (s) said.push(s);
  }
  return { said, ask, since };
}
