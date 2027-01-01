// idle-worktree: which of a project's worktrees already holds a built build folder and has nobody working in it (KWB-585). A new
// worktree's first build configures and compiles everything; a built one compiles what changed. Read by `kit.mjs worktree add`,
// which switches an idle one to the new branch, and by inside-the-project, which names one where a new worktree is asked for.
//   buildTrees, builtFolders            from lib/built.mts
//   hasOwnCommit(tree, env, branch)     whether the branch was ever worked on (a commit in its reflog)
//   survey(main, how)                   each worktree with a built folder: idle, or why it is not
//   whyBusy(main, tree, how)            one worktree judged now (`clean`, just before it removes anything)
// Idle: not the base, not the caller's, not one a live session runs from (lib/session-lease.mts, KWB-649), not locked, nothing uncommitted, no process in it, no agent's heartbeat lately, HEAD on the remote, and
// not one just made or switched that nobody has committed in yet.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { unpushed } from './branches-ahead.mts';
import { builtFolders } from './built.mts';
import { listWorktrees } from './disk.mts';
import { gitRun } from './git-run.mts';
import { parseJson } from './json.mts';
import { processTable } from './own-processes.mts';
import type { ProcessRow } from './own-processes.mts';
import { real } from './project.mts';
import { target, urlOf } from './remote-heads.mts';
import type { GitEnv, GitGuards } from './remote-heads.mts';
import { baseTree } from './reuse-pool.mts';
import { sessionOn } from './session-lease.mts';

export { buildTrees, builtFolders } from './built.mts';

const MINUTE = 60_000;
const BEAT_QUIET = 10 * MINUTE;        // an agent beats at every tool call: this long without one, it is done
const CALL_RUNNING = 120 * MINUTE;     // a beat that began a call and saw no end of it: the call may still run
const UNTOUCHED = 120 * MINUTE;        // a branch with no commit of its own, made or switched this lately: its agent has not committed yet
const NAMED = 30 * MINUTE;             // another agent's call named it this lately: it may read or run from it again (KWB-696)

const git = (cwd: string, env: GitEnv, args: readonly string[]) => gitRun([...args], { cwd, env, timeoutMs: 30_000 });

export function hasOwnCommit(tree: string, env: GitEnv, branch: string): boolean {
  return git(tree, env, ['reflog', 'show', '--format=%gs', branch]).stdout.split('\n').some((l) => /^(commit|cherry-pick|revert)\b/.test(l));
}

/** The folder each process works in (lsof); empty where there is no lsof, and then only command lines are read. */
function workingFolders(): Map<number, string> {
  const r = spawnSync('lsof', ['-a', '-d', 'cwd', '-Fpn'], { encoding: 'utf8', timeout: 5000, maxBuffer: 16 * 1024 * 1024 });
  const found = new Map<number, string>();
  let pid = 0;
  for (const line of String(r.stdout ?? '').split('\n')) {
    if (line.startsWith('p')) pid = Number(line.slice(1));
    else if (line.startsWith('n')) found.set(pid, line.slice(1));
  }
  return found;
}

export interface Running { rows: readonly ProcessRow[]; cwds: ReadonlyMap<number, string> }

/** The machine's processes but this one and those above it (the shell that asks names the paths it asks about). */
export function running(rows: readonly ProcessRow[] = processTable(), cwds: ReadonlyMap<number, string> = workingFolders(), self = process.pid): Running {
  const byPid = new Map(rows.map((r) => [r.pid, r]));
  const mine = new Set<number>();
  for (let p = self; p > 1 && !mine.has(p); p = byPid.get(p)?.ppid ?? 0) mine.add(p);
  return { rows: rows.filter((r) => !mine.has(r.pid)), cwds: new Map([...cwds].filter(([pid]) => !mine.has(pid))) };
}

const escaped = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function processIn(tree: string, now: Running): number | null {
  const paths = [...new Set([tree, real(tree)])];
  const named = new RegExp(`(?:${paths.map(escaped).join('|')})(?=$|[/\\s'":;,)])`);
  const inside = (dir: string): boolean => paths.some((p) => dir === p || dir.startsWith(`${p}/`));
  return now.rows.find((r) => named.test(r.cmd))?.pid ?? [...now.cwds].find(([, dir]) => inside(dir))?.[0] ?? null;
}

/** Minutes since an agent worked in the worktree, when that is lately enough to mean it still does; else null. */
function beating(main: string, tree: string, now: number): number | null {
  try {
    const beat = parseJson<{ t?: string; event?: string }>(readFileSync(join(main, '.claude', 'logs', 'heartbeats', `${basename(tree)}.json`), 'utf8')) ?? {};
    const since = now - Date.parse(beat.t ?? '');
    return since < (beat.event === 'pre' ? CALL_RUNNING : BEAT_QUIET) ? Math.max(0, Math.round(since / MINUTE)) : null;
  } catch {
    return null;   // no beat: no agent of this project has worked there
  }
}

/** Minutes since another agent's call named the worktree, when lately; else null. */
function named(main: string, tree: string, now: number): number | null {
  try {
    const note = parseJson<{ t?: string }>(readFileSync(join(main, '.claude', 'logs', 'heartbeats', 'named', `${basename(tree)}.json`), 'utf8'));
    const since = now - Date.parse(note?.t ?? '');
    return since < NAMED ? Math.max(0, Math.round(since / MINUTE)) : null;
  } catch {
    return null;   // no note: no other agent named it
  }
}

export interface Survey { env: GitEnv; guards?: GitGuards; caller?: string; now?: number; processes?: Running;
  /** git's locked worktrees, read once by a caller that judges many (KWB-617): listing 200 takes 200 ms each time. */
  locked?: ReadonlySet<string> }

/** Why a worktree may not be switched, or null when it is idle. `locked` is git's own lock on it. */
function busy(main: string, tree: string, locked: boolean, how: Survey & { processes: Running }): string | null {
  const { env } = how;
  const at = how.caller === undefined ? '' : real(how.caller);
  const here = real(tree);
  if (at === here || at.startsWith(`${here}/`)) return 'this session works in it';
  if (here === real(baseTree(main))) return 'it is the base worktree, which stays on the trunk';
  if (locked) return 'git has it locked';
  const now = how.now ?? Date.now();
  const session = sessionOn(main, tree, env, now);
  if (session !== null) return session;
  const status = git(tree, env, ['--no-optional-locks', 'status', '--porcelain']);
  if (!status.ok) return 'git status fails in it';
  if (status.stdout.trim()) return 'it holds uncommitted work';
  const pid = processIn(tree, how.processes);
  if (pid !== null) return `a process runs in it (pid ${pid})`;
  const minutes = beating(main, tree, now);
  if (minutes !== null) return `an agent worked in it ${minutes} min ago`;
  const seen = named(main, tree, now);
  if (seen !== null) return `an agent named it ${seen} min ago`;
  const branch = git(tree, env, ['symbolic-ref', '-q', '--short', 'HEAD']).stdout.trim();
  if (branch && !hasOwnCommit(tree, env, branch)) {
    const moved = Number(git(tree, env, ['log', '-g', '-1', '--date=unix', '--format=%gd', 'HEAD']).stdout.match(/\{(\d+)\}/)?.[1] ?? 0) * 1000;
    if (now - moved < UNTOUCHED) return `its branch ${branch} was just made and has no commit yet`;
  }
  if (git(tree, env, ['for-each-ref', '--contains', 'HEAD', '--count=1', 'refs/remotes']).stdout.trim()) return null;
  // a push by URL moves no tracking ref: the git guard's own look at the remote settles it
  const cfg = how.guards ?? {};
  if (branch && urlOf(tree, env, target(tree, env, branch).remote, cfg) && unpushed(tree, env, branch, cfg) === null) return null;
  return 'its HEAD is not pushed';
}

/** The worktrees git has locked, by real path. */
export const lockedIn = (main: string, env: GitEnv): Set<string> => new Set(git(main, env, ['worktree', 'list', '--porcelain']).stdout.split('\n\n')
  .filter((e) => /^locked/m.test(e)).map((e) => real(e.match(/^worktree (.+)$/m)?.[1] ?? '')));

/** Why one worktree may not be switched or cleared, judged now; null when it is idle. */
export const whyBusy = (main: string, tree: string, how: Survey): string | null =>
  busy(main, tree, (how.locked ?? lockedIn(main, how.env)).has(real(tree)), { ...how, processes: how.processes ?? running() });

export interface Surveyed { tree: string; built: string[]; why: string | null }

/** Each worktree under .claude/worktrees that holds a built folder, idle (`why` null) or not, judged one at a time as it is read. */
export function* survey(main: string, how: Survey): Generator<Surveyed> {
  let processes = how.processes;
  const locked = lockedIn(main, how.env);
  for (const tree of listWorktrees(main)) {
    const built = builtFolders(tree);
    if (!built.length) continue;
    processes ??= running();
    yield { tree, built, why: busy(main, tree, locked.has(real(tree)), { ...how, processes }) };
  }
}
