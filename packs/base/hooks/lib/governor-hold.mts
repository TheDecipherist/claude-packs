// governor-hold (KWB-636): a granted job held to its share. The governor counted jobs, not the processes a job starts itself: one
// script running six judges at once on a grant of two took the machine to load 31 on 18 cores. `governed` asks here every second:
// of the processes in the job's group that are using a core (no child of their own, and running or gaining CPU time), at most as
// many as the grant run; the newest of the others are stopped (SIGSTOP), and one is resumed (SIGCONT) as each place frees. A process
// waiting on a stopped one uses no core, so its place goes back to the stopped one: nothing waits for ever.
//   processRows() -> [{ pid, ppid, pgid, stat, cpu }]     holdStep(rows, state, cores, now) -> { stop, resume }
//   holdGroup(pgid, cores) -> release() (resumes all it stopped)
import { spawnSync } from 'node:child_process';

export interface Row { pid: number; ppid: number; pgid: number; stat: string; cpu: number }
/** What is kept between two looks: each process's CPU seconds and when they were read, and the ones this hold stopped. */
export interface HoldState { seen: Map<number, { cpu: number; at: number }>; stopped: Set<number> }
export interface Step { stop: number[]; resume: number[] }

/** A process that gained this share of a core since the last look is using one. */
const BUSY_SHARE = 0.2;
export const HOLD_EVERY_MS = 1000;

/** `[[dd-]hh:]mm:ss.ss`, ps's CPU time, as seconds. */
export function secondsOf(time: string): number {
  const [clock = '', days = '0'] = time.split('-').reverse();
  return Number(days) * 86_400 + clock.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
}

export function processRows(): Row[] {
  const r = spawnSync('ps', ['-axo', 'pid=,ppid=,pgid=,stat=,time='], { encoding: 'utf8', timeout: 5000, maxBuffer: 1 << 26 });
  return String(r.stdout ?? '').split('\n').map((line) => line.trim().split(/\s+/)).filter((w) => w.length === 5)
    .map(([pid, ppid, pgid, stat = '', time = '']) => ({ pid: Number(pid), ppid: Number(ppid), pgid: Number(pgid), stat, cpu: secondsOf(time) }));
}

/** Which of the group's processes to stop and to resume now, so that at most `cores` of them use a core. */
export function holdStep(group: readonly Row[], state: HoldState, cores: number, now: number): Step {
  const parents = new Set(group.map((r) => r.ppid));
  const live = group.filter((r) => !r.stat.startsWith('Z'));
  const busy = live.filter((r) => {
    const was = state.seen.get(r.pid);
    const gained = was !== undefined && now > was.at && (r.cpu - was.cpu) / ((now - was.at) / 1000) >= BUSY_SHARE;
    return !parents.has(r.pid) && !state.stopped.has(r.pid) && (r.stat.startsWith('R') || gained);
  }).sort((a, b) => a.pid - b.pid);
  for (const r of live) state.seen.set(r.pid, { cpu: r.cpu, at: now });
  for (const pid of state.stopped) if (!live.some((r) => r.pid === pid)) state.stopped.delete(pid);
  const stop = busy.slice(cores).map((r) => r.pid);
  const resume = [...state.stopped].slice(0, Math.max(0, cores - busy.length));
  for (const pid of stop) state.stopped.add(pid);
  for (const pid of resume) state.stopped.delete(pid);
  return { stop, resume };
}

const signal = (pid: number, sig: 'SIGSTOP' | 'SIGCONT'): void => { try { process.kill(pid, sig); } catch { /* ended meanwhile */ } };

/** Holds the process group `pgid` to `cores` until the returned release is called, which resumes whatever it stopped. */
export function holdGroup(pgid: number, cores: number): () => void {
  const state: HoldState = { seen: new Map(), stopped: new Set() };
  const look = setInterval(() => {
    const group = processRows().filter((r) => r.pgid === pgid);
    if (group.find((r) => r.pid === pgid)?.stat.startsWith('T')) return;   // the watchdog paused the whole job: nothing of it is resumed here
    const step = holdStep(group, state, cores, Date.now());
    for (const pid of step.stop) signal(pid, 'SIGSTOP');
    for (const pid of step.resume) signal(pid, 'SIGCONT');
  }, HOLD_EVERY_MS);
  look.unref();
  return () => {
    clearInterval(look);
    for (const pid of state.stopped) signal(pid, 'SIGCONT');
    state.stopped.clear();
  };
}
