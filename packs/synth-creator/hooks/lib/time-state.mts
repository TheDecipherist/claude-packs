// time-guard's memory and its looks at the machine: the state kept between calls (in the caller's temp folder, outside the
// project), the worktrees' git status, who owns a worktree, and the scan of every worktree that runs in a process of its own
// (KWB-24: a synth's 125 worktrees took over a minute, so the hook never waits on it). Nothing here reads the process: the
// project, the environment and the time are the caller's.
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { gitRun } from './git-run.mts';
import { readText } from './files.mts';
import { readJson, toJson, writeJson } from './json.mts';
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
  looked?: number;                                 // when the machine was last looked at
  seen?: Record<string, number>;                   // agent -> when it last ran anything
  session?: Record<string, string>;                // agent -> the session its last call was made in (KWB-387)
  owner?: Record<string, string>;                  // worktree name -> the agent that works in it
  wt?: Record<string, string>;                     // agent -> its worktree's path
  wrote?: Record<string, Record<string, boolean>>; // agent -> worktree -> it has written there
  checked?: Record<string, number>;                // worktree -> when its git was last asked
  firstIn?: Record<string, number>;                // "<agent> <worktree>" -> the agent's first call there (KWB-316)
  told?: Record<string, number>;                   // finding key -> when it was last said
  scanned?: number;
  lateTold?: number;
  lookTold?: number;                               // the last look (time-look.mts) whose findings were said
  lateSeen?: Record<string, number>;               // worktree name -> when the controller was last told it holds unsaved work (KWB-451)
  shared?: Record<string, number>;                 // worktree name -> when a brief declared it shared by design (KWB-450)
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
    // a tool's cache folder (.cache/) is no work a commit would take: a clean worktree read as stalled for one (KWB-269)
    if (!f || /^(build|listen\/|screenshots\/)/.test(f) || f.includes('/build') || /(?:^|\/)\.cache\//.test(f)) continue;
    // ctime, when the file last changed on this disk: a copy keeps its source's mtime (KWB-317: a kit update's files read as 1,444 min unsaved)
    const untracked = line.startsWith('??');
    try { const t = statSync(join(wt, f)).ctimeMs / 1000; if (untracked && (untrackedSince === undefined || t < untrackedSince)) continue; oldest = oldest === null ? t : Math.min(oldest, t); } catch { /* gone */ }
  }
  return oldest === null ? null : (now - oldest) / 60;
}

/** The project's agent worktrees (folders under .claude/worktrees that hold a .git). */
export function listWorktrees(projectRoot: string): string[] {
  const root = join(projectRoot, '.claude', 'worktrees');
  try {
    return readdirSync(root).sort().map((d) => join(root, d)).filter((d) => { try { statSync(join(d, '.git')); return true; } catch { return false; } });
  } catch { return []; }
}

/** Is this agent still running, by the cap hook's count? Unknown state counts as running (the safe side). */
export function agentRunning(aid: string, env: Env): boolean {
  const st = readJson<Record<string, { running?: Record<string, unknown>; known?: Record<string, unknown> } | null>>(join(env['HOME'] ?? homedir(), '.claude/agent-cap-state.json'));
  if (!st) return true;
  const sessions = Object.values(st).filter((s): s is { running?: Record<string, unknown>; known?: Record<string, unknown> } => Boolean(s) && typeof s === 'object');
  if (sessions.some((s) => aid in (s.running ?? {}))) return true;
  return !sessions.some((s) => aid in (s.known ?? {}));
}

/** Whether the kit's agent ledger (agent-ledger's `.claude/logs/agents.jsonl`) holds this agent's finish: an agent id is used once, so
 *  any finish of it means it has ended (KWB-315: the agent-cap state agentRunning reads is no longer written). */
export function agentFinished(aid: string, projectRoot: string): boolean {
  const ledger = readText(join(projectRoot, '.claude/logs/agents.jsonl')) ?? '';
  const id = toJson(aid);   // the ledger's own spelling of the id, as agent-ledger wrote it
  return ledger.split('\n').some((line) => line.includes('"event":"finish"') && line.includes(`"agent":${id}`));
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

/** The scan itself, run by `--scan-worktrees` in a process of its own: every worktree's unsaved age into late.json. */
export function scanNow(place: Place, now: number): number {
  const list = lateOf(Object.fromEntries(listWorktrees(place.projectRoot).map((wt) => [wt, unsavedMin(wt, now, place.env)])));
  try { mkdirSync(place.stateDir, { recursive: true }); writeJson(join(place.stateDir, 'late.json'), { at: now, list }); } catch { /* next time */ }
  return 0;
}

/** Starts the scan detached, so the event never waits on it; `self` is the hook's own file, run with `--scan-worktrees`. */
export function scanLater(place: Place, self: string): void {
  try { spawn(process.execPath, [self, '--scan-worktrees'], { cwd: place.projectRoot, detached: true, stdio: 'ignore', env: { ...place.env } }).unref(); } catch { /* next time */ }
}
