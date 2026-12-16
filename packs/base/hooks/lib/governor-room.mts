// How much of the machine a whole build may take, by who is using it (KWB-438). Nobody at it (no key or mouse for AWAY_MS): all of it,
// shared between the projects working. Somebody at it and one project working: 80 %. More than one: no more than the usual budget.
// A build that took the machine never holds up the rest: jobs of one or two cores pass it, and nothing is paused for its load.
//   useOf(env, platform, now) -> { away, projects }     roomOf(host, request, jobs) -> { slots, cap } or null
//   watchedHost(env, platform) -> the real machine, with who uses it
//   passing(jobs, want) -> cores                  ceilingNow(host, jobs) -> the load nothing is paused under
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { HARD_SHARE, budgetOf, machineHost, type GovernorHost } from './governor-budget.mts';
import type { Job } from './governor-store.mts';
import { claudeHome, sessionsDir } from './run-transcripts.mts';
import type { Env } from './types.d.mts';

/** No key or mouse for this long: nobody is at the machine. */
export const AWAY_MS = 15 * 60_000;
/** A project whose sessions wrote nothing for this long is not working. */
export const WORKING_MS = 10 * 60_000;
/** The cores small jobs may take beside a build that has the machine, and the most one of them gets. */
const PASS_CORES = 4;
const PASS_EACH = 2;
const NS_PER_MS = 1e6;

/** Who uses the machine now: nobody at the keyboard, and the projects (by projectKey) Claude Code is working in. */
export interface MachineUse { away: boolean; projects: readonly string[] }

/** A project's name in Claude Code's sessions folder, its worktrees counted as the project. */
export const projectKey = (project: string): string => sessionsDir(project, '').split('/').pop()?.replace(/--claude-worktrees-.*$/, '') ?? '';

/** Since the last key or mouse move; 0 where the system cannot say (only macOS is asked), so somebody is taken to be there. */
function idleMs(platform: string): number {
  if (platform !== 'darwin') return 0;
  try {
    const out = execFileSync('ioreg', ['-c', 'IOHIDSystem', '-d', '4'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 3000 });
    return Number(out.match(/"HIDIdleTime" = (\d+)/)?.[1] ?? 0) / NS_PER_MS;
  } catch { return 0; }
}

const entries = (dir: string): string[] => { try { return readdirSync(dir); } catch { return []; } };
const touched = (file: string): number => { try { return statSync(file).mtimeMs; } catch { return 0; } };

/** The projects with a session written to in the last WORKING_MS. */
function workingProjects(env: Env, now: number): string[] {
  const base = join(claudeHome(env), 'projects');
  const live = entries(base).filter((dir) =>
    entries(join(base, dir)).some((f) => f.endsWith('.jsonl') && now - touched(join(base, dir, f)) < WORKING_MS));
  return [...new Set(live.map(projectKey))];
}

export const useOf = (env: Env, platform: string, now: number): MachineUse =>
  ({ away: idleMs(platform) >= AWAY_MS, projects: workingProjects(env, now) });

/** How long one look holds, so a build waiting its turn does not look twice a second. */
const LOOK_MS = 15_000;

/** The machine with its use looked up when asked; a planted machine (a test's cores or load) has none. */
export function watchedHost(env: Env, platform: string): GovernorHost {
  const host = machineHost(env);
  if (env['CLAUDE_PACKS_GOVERNOR_CORES'] || env['CLAUDE_PACKS_GOVERNOR_LOAD']) return host;
  let seen: { at: number; use: MachineUse } | null = null;
  return { ...host, use: () => {
    const now = host.now();
    if (seen === null || now - seen.at > LOOK_MS) seen = { at: now, use: useOf(env, platform, now) };
    return seen.use;
  } };
}

/** The slots and the most one build may take when the machine is free for it; null when the usual budget holds. */
export function roomOf(host: GovernorHost, project: string | undefined, jobs: readonly Job[]): { slots: number; cap: number } | null {
  if (host.use === undefined || budgetOf(host, project).set) return null;
  const { away, projects } = host.use();
  const others = [project, ...jobs.map((j) => j.project)].filter((p): p is string => Boolean(p)).map(projectKey);
  const working = new Set([...projects, ...others]).size;
  if (away) return { slots: host.cores, cap: Math.floor(host.cores / Math.max(1, working)) };
  const most = Math.max(1, Math.floor(host.cores * HARD_SHARE));
  return working <= 1 ? { slots: most, cap: most } : null;
}

/** The cores a small job gets beside a build that took the machine: what it wants up to two, while four are not yet passed; else 0. */
export function passing(jobs: readonly Job[], want: number | null): number {
  const big = jobs.find((j) => j.grown);
  const cores = want ?? PASS_EACH;
  if (big === undefined || cores > PASS_EACH) return 0;
  const beside = jobs.filter((j) => j !== big && j.start >= big.start).reduce((sum, j) => sum + j.slots, 0);
  return beside + cores <= PASS_CORES ? cores : 0;
}

/** The load over which a job is paused: the budget's ceiling, or the whole machine while a build has it. */
export const ceilingNow = (host: GovernorHost, jobs: readonly Job[]): number => (jobs.some((j) => j.grown) ? host.cores : budgetOf(host).ceiling);
