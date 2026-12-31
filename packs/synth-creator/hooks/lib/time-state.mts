// time-guard's memory and its looks at the machine: the state kept between calls (in the caller's temp folder, outside the
// project), the worktrees' git status, who owns a worktree, and the scan of every worktree that runs in a process of its own
// (KWB-24: a synth's 125 worktrees took over a minute, so the hook never waits on it). Nothing here reads the process: the
// project, the environment and the time are the caller's.
import { spawn } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { ownerPushes, unpushed } from './branches-ahead.mts';
import { gitOut, gitRun } from './git-run.mts';
import { failed } from './remote-heads.mts';
import type { GitGuards } from './remote-heads.mts';
import { listWorktrees } from './disk.mts';
import { readText } from './files.mts';
import { parseJson, readJson, toJson, writeJson } from './json.mts';
import { LIMITS } from './time-findings.mts';
import type { Env } from './types.d.mts';

/** Where a call happens: the project's main folder, whether the call is inside one of its worktrees, the state folder and the environment. */
export interface Place { projectRoot: string; inWorktree: boolean; stateDir: string; env: Env }

export function placeOf(projectDir: string, env: Env): Place {
  const dir = resolve(projectDir);
  const projectRoot = dir.replace(/\/\.claude\/worktrees\/[^/]+(\/.*)?$/, '');
  return {
    projectRoot, inWorktree: dir !== projectRoot, env,
    stateDir: join(env['TMPDIR'] ?? tmpdir(), `time-guard-${basename(projectRoot).replace(/[^\w.-]/g, '-') || 'project'}`),
  };
}

/** What the guard remembers between calls, per agent and per worktree. */
export interface GuardState {
  starts?: Record<string, number>;                 // tool call id -> when it started
  inputs?: Record<string, string>;                 // tool call id -> what a measurement read, at its start (KWB-645)
  looked?: number;                                 // when the machine was last looked at
  seen?: Record<string, number>;                   // agent -> when it last ran anything
  session?: Record<string, string>;                // agent -> the session its last call was made in (KWB-387)
  owner?: Record<string, string>;                  // worktree's absolute path -> the agent that works in it (KWB-652)
  wt?: Record<string, string>;                     // agent -> its worktree's path
  wrote?: Record<string, Record<string, boolean>>; // agent -> worktree -> it has written there
  checked?: Record<string, number>;                // worktree -> when its git was last asked
  firstIn?: Record<string, number>;                // "<agent> <worktree path>" -> the agent's first call there (KWB-316)
  told?: Record<string, number>;                   // finding key -> when it was last said
  scanned?: number;
  lateTold?: number;
  lookTold?: number;                               // the last look (time-look.mts) whose findings were said
  lateSeen?: Record<string, number>;               // worktree name -> when the controller was last told it holds unsaved work (KWB-451)
  shared?: Record<string, number>;                 // worktree path -> when a brief declared it shared by design (KWB-450)
  [key: string]: unknown;
}

/** The background scan's finding: when it was made and the worktrees holding work unsaved for long. */
export interface Late { at: number; list: string[] }

export const loadState = ({ stateDir }: Place): GuardState => readJson<GuardState>(join(stateDir, 'state.json')) ?? {};
/** The guard never stops work by failing itself: a state that cannot be written is only lost. */
export function saveState({ stateDir }: Place, st: GuardState): void {
  try { mkdirSync(stateDir, { recursive: true }); writeJson(join(stateDir, 'state.json'), st); } catch { /* next time */ }
}
export const readLate = ({ stateDir }: Place): Late | null => readJson<Late>(join(stateDir, 'late.json'));

const GIT_WAIT_MS = 10_000;
/** What a tool makes and nobody commits, ignored by the project or not. */
const GENERATED = /(?:^|\/)(?:\.cache|__pycache__|\.pytest_cache|node_modules)\/|\.pyc$/;

/** Minutes since the last commit of the repo at `cwd`, or null when it has none. */
export function lastCommitMin(cwd: string, now: number, env: Env): number | null {
  const r = gitRun(['log', '-1', '--format=%ct'], { cwd, env, timeoutMs: GIT_WAIT_MS });
  const out = r.ok ? r.stdout.trim() : '';
  return out ? (now - Number(out)) / 60 : null;
}

/** Minutes since the OLDEST change not yet committed in a worktree (build folders left out); null when it is clean. Tracked changes
 *  always count. An untracked file counts only when it changed at or after `untrackedSince` (seconds since the epoch: when a session
 *  first worked in the worktree), so what other branches left there is not work this session owes a save (KWB-461); omitted, none count. */
export function unsavedMin(wt: string, now: number, env: Env, untrackedSince?: number): number | null {
  const r = gitRun(['--no-optional-locks', '-C', wt, 'status', '--porcelain', '--untracked-files=all'], { cwd: wt, env, timeoutMs: GIT_WAIT_MS });
  if (!r.ok) return null;
  let oldest: number | null = null;
  for (const line of r.stdout.split('\n')) {
    const f = line.slice(3).trim().replace(/^"|"$/g, '');
    // a tool's cache is no work a commit would take: a clean worktree read as stalled for one (KWB-269, KWB-643: __pycache__ held 612 min)
    if (!f || /^(build|listen\/|screenshots\/)/.test(f) || f.includes('/build') || GENERATED.test(f)) continue;
    // ctime, when the file last changed on this disk: a copy keeps its source's mtime (KWB-317: a kit update's files read as 1,444 min unsaved)
    const untracked = line.startsWith('??');
    try { const t = statSync(join(wt, f)).ctimeMs / 1000; if (untracked && (untrackedSince === undefined || t < untrackedSince)) continue; oldest = oldest === null ? t : Math.min(oldest, t); } catch { /* gone */ }
  }
  return oldest === null ? null : (now - oldest) / 60;
}

const REMOTE_WAIT_MS = 5_000;

/** Minutes since the oldest commit of the worktree's branch that its remote lacks; null when the remote holds them all, when there is
 *  nothing to compare with (no remote, no branch, GitHub unreached) or when only the owner pushes that branch. Judged as git-guard
 *  judges it: a push by URL moves no tracking ref, so the remote is asked before a commit is called unpushed. */
function unpushedMin(wt: string, now: number, env: Env, git: GitGuards): number | null {
  const at = { cwd: wt, env, timeoutMs: GIT_WAIT_MS };
  const branch = gitOut(['symbolic-ref', '-q', '--short', 'HEAD'], at);
  if (ownerPushes(git, branch)) return null;
  const off = unpushed(wt, env, branch, { ...git, until: Date.now() + REMOTE_WAIT_MS });
  const oldest = off && !failed(off) ? off.commits.at(-1)?.sha : undefined;
  const made = oldest ? Number(gitOut(['log', '-1', '--format=%ct', oldest], at)) : 0;
  return made ? (now - made) / 60 : null;
}

/** KWB-547: how long the worktree has held unsaved work, asked of git now: the older of its uncommitted change (unsavedMin) and its
 *  unpushed commit, the latter never older than `sinceMin` (the agent's own time there); null when it is clean and pushed. */
export function unsavedNow(wt: string, now: number, env: Env, opts: { since?: number | undefined; sinceMin?: number; git?: GitGuards | undefined } = {}): number | null {
  const dirty = unsavedMin(wt, now, env, opts.since);
  const ahead = unpushedMin(wt, now, env, opts.git ?? {});
  const ages = [dirty, ahead === null ? null : Math.min(ahead, opts.sinceMin ?? ahead)].filter((a): a is number => a !== null);
  return ages.length ? Math.max(...ages) : null;
}

/** Is this agent still running, by the cap hook's count? Unknown state counts as running (the safe side). */
export function agentRunning(aid: string, env: Env): boolean {
  const st = readJson<Record<string, { running?: Record<string, unknown>; known?: Record<string, unknown> } | null>>(join(env['HOME'] ?? homedir(), '.claude/agent-cap-state.json'));
  if (!st) return true;
  const sessions = Object.values(st).filter((s): s is { running?: Record<string, unknown>; known?: Record<string, unknown> } => Boolean(s) && typeof s === 'object');
  if (sessions.some((s) => aid in (s.running ?? {}))) return true;
  return !sessions.some((s) => aid in (s.known ?? {}));
}

/** Whether the kit's agent ledger (agent-ledger's `.claude/logs/agents.jsonl`) holds a finish of this agent made at or after
 *  `heard` (seconds: its last tool call). A resumed agent keeps its id, so a call after a finish reopens its claim (KWB-655); the
 *  agent-cap state agentRunning reads is no longer written (KWB-315). */
export function agentFinished(aid: string, projectRoot: string, heard: number): boolean {
  const ledger = readText(join(projectRoot, '.claude/logs/agents.jsonl')) ?? '';
  const id = toJson(aid);   // the ledger's own spelling of the id, as agent-ledger wrote it
  return ledger.split('\n').some((line) => line.includes('"event":"finish"') && line.includes(`"agent":${id}`)
    && !(Date.parse(parseJson<{ t?: string }>(line)?.t ?? '') / 1000 < Math.floor(heard)));
}

/** What the controller tells of worktrees holding work unsaved for long. */
export const lateOf = (unsaved: Readonly<Record<string, number | null>>): string[] =>
  Object.entries(unsaved).filter((e): e is [string, number] => e[1] !== null && e[1] > LIMITS.save).map(([wt, u]) => `${wt.split('/').pop()} (${u.toFixed(0)} min)`);

/** The controller's news from the scan's list (entries `name (N min)`): a worktree is told when it is new in the list, or again after
 *  LIMITS.lateRepeat minutes; one that is still there, unchanged, is not said at every scan, and one that left the list and came back is new (KWB-451). */
export function lateNews(list: readonly string[], st: GuardState, now: number): string[] {
  const seen = (st.lateSeen ??= {});
  const names = new Set(list.map((e) => e.split(' ')[0] ?? ''));
  for (const name of Object.keys(seen)) if (!names.has(name)) delete seen[name];
  return list.filter((e) => {
    const name = e.split(' ')[0] ?? '';
    if (now - (seen[name] ?? -Infinity) < LIMITS.lateRepeat * 60) return false;
    seen[name] = now;
    return true;
  });
}

/** The scan's entries about to be told, each asked of git again: the list is as old as the scan, and a worktree saved since is not
 *  told (KWB-547), and is new the next time it stalls. */
export function stillLate(place: Place, list: readonly string[], st: GuardState, now: number, git?: GitGuards): string[] {
  return list.flatMap((entry) => {
    const name = entry.split(' ')[0] ?? '';
    const wt = join(place.projectRoot, '.claude', 'worktrees', name);
    const still = lateOf({ [wt]: unsavedNow(wt, now, place.env, { git }) });
    if (!still.length) delete st.lateSeen?.[name];
    return still;
  });
}

/** The scan itself, run by `--scan-worktrees` in a process of its own: every worktree's unsaved age into late.json. */
export function scanNow(place: Place, now: number, git?: GitGuards): number {
  const list = lateOf(Object.fromEntries(listWorktrees(place.projectRoot).map((wt) => [wt, unsavedNow(wt, now, place.env, { git })])));
  try { mkdirSync(place.stateDir, { recursive: true }); writeJson(join(place.stateDir, 'late.json'), { at: now, list }); } catch { /* next time */ }
  return 0;
}

/** Starts the scan detached, so the event never waits on it; `self` is the hook's own file, run with `--scan-worktrees`. */
export function scanLater(place: Place, self: string): void {
  try { spawn(process.execPath, [self, '--scan-worktrees'], { cwd: place.projectRoot, detached: true, stdio: 'ignore', env: { ...place.env } }).unref(); } catch { /* next time */ }
}
