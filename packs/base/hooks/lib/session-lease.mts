// session-lease: which folders a live Claude Code session holds, so the reuse pool never switches or clears one (KWB-649). A session
// reads its hooks from $CLAUDE_PROJECT_DIR; when that is a worktree, switching its branch changes the laws the whole session runs.
// The claude process's own folder does not say it (a session moves into a worktree and its process stays where it was started), and
// the process looks leave out the asker's own session, so the heartbeat hook writes it down at every call:
// .claude/logs/sessions/<session>.json = { t, pid, dirs } (the project folder, and the lead's own folder, never a sub-agent's).
//   recordSession(main, event, env, now)   the heartbeat's write
//   sessionOn(main, tree, env, now)        why `tree` is held by a session, or null
import { mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { readJson, writeJson } from './json.mts';
import { real } from './project.mts';
import type { Env, HookEvent } from './types.d.mts';

const HOUR = 3_600_000;
const NO_PID_LASTS = 12 * HOUR;      // nothing to ask whether it lives: a session quiet this long is taken as ended
const PID_LASTS = 7 * 24 * HOUR;     // a pid that answers after this long is another process's by now

interface Lease { t?: string; pid?: number | null; dirs?: string[] }

const folderOf = (main: string): string => join(main, '.claude', 'logs', 'sessions');

export function recordSession(main: string, ev: HookEvent, env: Env, now: number): void {
  const id = String(ev.session_id ?? '').replace(/[^\w.-]/g, '');
  if (!id) return;
  const own = [env['CLAUDE_PROJECT_DIR'], ev.agent_id ? undefined : ev.cwd].filter((d): d is string => Boolean(d));
  const lease: Lease = { t: new Date(now).toISOString(), pid: Number(env['CLAUDE_PID']) || null, dirs: own.map((d) => resolve(d)) };
  try { mkdirSync(folderOf(main), { recursive: true }); } catch { return; }   // no record is no refusal
  writeJson(join(folderOf(main), `${id}.json`), lease);
}

function alive(pid: number): boolean {
  try { process.kill(pid, 0); return true; } catch (error) { return (error as NodeJS.ErrnoException).code === 'EPERM'; }
}

function live(lease: Lease, now: number): boolean {
  const since = now - Date.parse(lease.t ?? '');
  return lease.pid ? since < PID_LASTS && alive(lease.pid) : since < NO_PID_LASTS;
}

const leasesIn = (main: string): Lease[] => {
  try {
    return readdirSync(folderOf(main)).map((name) => readJson<Lease>(join(folderOf(main), name)) ?? {});
  } catch {
    return [];   // no record yet: only the asker's own CLAUDE_PROJECT_DIR speaks
  }
};

export function sessionOn(main: string, tree: string, env: Env, now: number): string | null {
  const here = real(tree);
  const inside = (dir: string): boolean => real(dir) === here || real(dir).startsWith(`${here}/`);
  const asker = env['CLAUDE_PROJECT_DIR'];
  const held = (asker !== undefined && asker !== '' && inside(asker))
    || leasesIn(main).some((lease) => (lease.dirs ?? []).some(inside) && live(lease, now));
  return held ? 'a live session runs from it' : null;
}
