// The governor's two lanes (KWB-662, vsynthgt KF-1934): compiles and links (kind `build`) have their own slots, apart from test runs and
// every other job, so a one-file rebuild never waits behind a judge that runs for an hour. Each lane may hold the budget's slots; both
// together never pass the last 20 % of the cores; and the load ceiling still answers for the total. A short compile and a compile that
// has waited its bound are the two that pass all of it (KWB-692): a build's wait never depends on when a test run ends.
//   inLane(a, b) -> whether two kinds share a lane        laneRoom(budget, jobs, kind) -> { used, open }
//   quickCores(cap) -> the cores a short compile starts on, whatever else runs
import { HARD_SHARE, type Budget } from './governor-budget.mts';
import type { Job, JobKind } from './governor-store.mts';

/** The cores a short compile starts on at once: under a budget or a ceiling the tests fill, it still starts. */
export const QUICK_CORES = 2;

export const inLane = (a: JobKind, b: JobKind): boolean => (a === 'build') === (b === 'build');

const slotsOf = (jobs: readonly Job[]): number => jobs.reduce((sum, j) => sum + j.slots, 0);

/** The slots the lane of `kind` holds, and those still open to it. */
export function laneRoom(budget: Budget, jobs: readonly Job[], kind: JobKind): { used: number; open: number } {
  const used = slotsOf(jobs.filter((j) => inLane(j.kind, kind)));
  const hard = Math.max(budget.slots, Math.floor(budget.cores * HARD_SHARE));
  return { used, open: Math.max(0, Math.min(budget.slots - used, hard - slotsOf(jobs))) };
}

/** A short compile's cores, whatever runs: other compiles, a full budget or the load (KWB-692). */
export const quickCores = (cap: number): number => Math.max(1, Math.min(QUICK_CORES, cap));
