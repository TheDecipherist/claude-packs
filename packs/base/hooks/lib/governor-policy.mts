// The load governor's answer (typescript order W8.8 items 0 and 0b): how many cores a job may use now, from the budget, the live load,
// the jobs in flight and the queue, by priority (the user, 2026-11-12: "if it says something like I am priority 0.3 then it can get max
// 3 cores ... it should be prioritized by what work is required before other things"). A priority P (0 to 1, default 0.5) is the most
// of the budget the job may hold (at least 1 core, so none starves); waiting jobs are served highest priority first, each one's share
// held for it before a lower one is granted; a waiting job's priority rises 0.1 every 5 minutes; the watchdog pauses the lowest first.
//   answerOn(host, state, request, ticket) -> Answer     agedPriority(p, since, now)     priorityCap(p, slots)
//   pauseOrder(jobs) / resumeOrder(jobs) -> the order the watchdog pauses and resumes in
import { DEFAULT_WANT, budgetOf, type Budget, type GovernorHost } from './governor-budget.mts';
import { DEFAULT_PRIORITY, type Ended, type GovernorState, type Job, type JobKind, type Waiter } from './governor-store.mts';
import { settingsFor, type JobSettings } from './governor-settings.mts';

/** A waiting job's priority rises this much for every AGING_EVERY_MS it waits. */
export const AGING_STEP = 0.1;
export const AGING_EVERY_MS = 5 * 60_000;
/** Float slack so 0.3 of 10 is 3 cores, not 2. */
const EPSILON = 1e-9;
const HUNDREDTHS = 100;

/** What a caller asks about: the kind of job, its priority, how many slots it wants whole (`want`), or, with none, as many as are free
 *  up to `upTo` (its kind's DEFAULT_WANT when not given), its project and its pid. */
export interface Request { kind?: JobKind; priority?: number; want?: number; project?: string; pid?: number; upTo?: number }

/** The straight answer: whether the job may start now (`go`), the cores free now, what a take would be granted at which priority and
 *  its settings, and the numbers behind it; `line` is the sentence `load ask` prints. */
export interface Answer {
  go: boolean;
  kind: JobKind;
  priority: number;
  free: number;
  grant: number;
  settings: JobSettings;
  load: number;
  /** Granted one core by the starvation floor (STARVE_MS), not by free load. */
  starved: boolean;
  budget: Budget;
  used: number;
  running: number;
  queued: number;
  paused: number;
  line: string;
}

const hundredths = (n: number): number => Math.round(n * HUNDREDTHS) / HUNDREDTHS;
const clampShare = (n: number): number => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : DEFAULT_PRIORITY);

/** The priority a request names, held to 0..1 (DEFAULT_PRIORITY when it names none). */
export const priorityOf = (request: Pick<Request, 'priority'>): number => hundredths(clampShare(request.priority ?? DEFAULT_PRIORITY));

/** A priority after waiting since `since`: AGING_STEP more for every AGING_EVERY_MS, never over 1. */
export const agedPriority = (priority: number, since: number, now: number): number =>
  hundredths(Math.min(1, priority + AGING_STEP * Math.floor(Math.max(0, now - since) / AGING_EVERY_MS)));

/** The most of `slots` a job of `priority` may hold: its share, at least 1. */
export const priorityCap = (priority: number, slots: number): number => Math.max(1, Math.min(slots, Math.floor(priority * slots + EPSILON)));

/** The running jobs in the order the watchdog pauses them: the lowest priority first, the newest first among equals. */
export const pauseOrder = (jobs: readonly Job[]): Job[] =>
  jobs.filter((j) => j.pausedAt === null).sort((a, b) => a.priority - b.priority || b.start - a.start);

/** The paused jobs in the order the watchdog resumes them: the highest priority first, the longest paused first among equals. */
export const resumeOrder = (jobs: readonly Job[]): Job[] =>
  jobs.filter((j) => j.pausedAt !== null).sort((a, b) => b.priority - a.priority || (a.pausedAt ?? 0) - (b.pausedAt ?? 0));

/** Where the caller stands: its aged priority and since when it waits (now, for a caller with no ticket). */
interface Place { priority: number; since: number }

function queuePlace(waiting: readonly Waiter[], request: Request, ticket: string | null, now: number): Place {
  const mine = waiting.find((w) => w.id === ticket);
  return mine ? { priority: agedPriority(mine.priority, mine.since, now), since: mine.since } : { priority: priorityOf(request), since: now };
}

/** The cores left for the caller once every job queued ahead of it (a higher aged priority, or as high and waiting longer) has its
 *  share held for it. */
function leftAfter(free: number, waiting: readonly Waiter[], me: Place, ticket: string | null, slots: number, now: number): { left: number; ahead: number } {
  const ahead = waiting.filter((w) => {
    if (w.id === ticket) return false;
    const p = agedPriority(w.priority, w.since, now);
    return p > me.priority || (p === me.priority && w.since < me.since);
  });
  const held = ahead.reduce((sum, w) => sum + Math.min(w.want, priorityCap(agedPriority(w.priority, w.since, now), slots)), 0);
  return { left: Math.max(0, free - held), ahead: ahead.length };
}

/** How long the first job in the queue waits under a load no kit job makes before it is granted one core anyway: the floor that keeps
 *  "at least 1 core, so none starves" true when the load is another project's ungoverned builds (supernova2_monitor W6.1, KWB-next). */
export const STARVE_MS = 20 * 60_000;

/** How long the 1-minute load average takes to show a job just started. */
export const LOAD_LAG_MS = 60_000;

/** The slots of the running jobs started inside the load average's minute: load the average has not seen yet, so a burst of asks
 *  cannot all read the same idle load (KWB: eight docling runs granted at once took an 18-core machine to 17.9). */
export const unseenLoad = (jobs: readonly Job[], now: number): number =>
  jobs.filter((j) => j.pausedAt === null && now - j.start < LOAD_LAG_MS).reduce((sum, j) => sum + j.slots, 0);

/** How long an ended job is remembered: five minutes on, under 1 % of it is left in the average. */
export const FADED_MS = 5 * LOAD_LAG_MS;

/** What the 1-minute average still holds of the jobs that ended: each rose toward its slots while it ran and fades since, both by the
 *  average's own minute. Taken off the load, so a build is not refused cores for the build before it (KWB-437). */
export const endedLoad = (ended: readonly Ended[], now: number): number =>
  ended.reduce((sum, e) => sum + e.slots * (1 - Math.exp((e.start - e.end) / LOAD_LAG_MS)) * Math.exp(Math.min(0, e.end - now) / LOAD_LAG_MS), 0);

const round1 = (n: number): string => (Math.round(n * 10) / 10).toFixed(1);
const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The answer for `request` on `state` (read under the lock by take, without it by ask). `ticket`: the caller's place in the queue. */
export function answerOn(host: GovernorHost, state: GovernorState, request: Request, ticket: string | null): Answer {
  const kind = request.kind ?? 'other';
  const budget = budgetOf(host, request.project);
  const now = host.now();
  const load = Math.max(0, host.load() - endedLoad(state.ended, now));
  const used = state.jobs.reduce((sum, j) => sum + j.slots, 0);
  const free = Math.max(0, Math.min(budget.slots - used, Math.floor(budget.ceiling - load - unseenLoad(state.jobs, now))));
  const me = queuePlace(state.waiting, request, ticket, now);
  const cap = priorityCap(me.priority, budget.slots);
  const { left, ahead } = leftAfter(free, state.waiting, me, ticket, budget.slots, now);
  const want = request.want === undefined ? null : Math.max(1, Math.min(Math.floor(request.want), cap));
  const grant = want === null ? Math.min(left, cap, Math.max(1, Math.floor(request.upTo ?? DEFAULT_WANT[kind]))) : want <= left ? want : 0;
  // the starvation floor: first in the queue, no kit job running to wait for, and waited STARVE_MS: one core
  const starved = grant < 1 && used === 0 && ahead === 0 && ticket !== null && now - me.since >= STARVE_MS;
  const given = starved ? 1 : grant;
  const go = given >= 1;
  // ask with no want: everything this priority may use now; with one: what it would be granted
  const shown = starved ? 1 : go && want !== null ? grant : Math.min(left, cap);
  const settings = settingsFor(kind, Math.max(1, shown));
  const tail = `load ${round1(load)} of ${budget.cores}, ceiling ${budget.ceiling}, ${plural(state.jobs.length, 'job')} running; priority ${me.priority}`;
  const line = go
    ? `you may use ${shown} cores now (${settings.words}); ${tail}`
    : `wait: ${waitReason({ budget, load, used, free, want, ahead, left })}; ${plural(left, 'core')} free; ${waitUntil(state.jobs, ahead)}; priority ${me.priority}`;
  const paused = state.jobs.filter((j) => j.pausedAt !== null).length;
  return { go, kind, priority: me.priority, free, grant: go ? given : 0, settings, load, budget, used, running: state.jobs.length,
    queued: state.waiting.length, paused, starved, line };
}

interface WaitFacts { budget: Budget; load: number; used: number; free: number; want: number | null; ahead: number; left: number }

function waitReason({ budget, load, used, free, want, ahead, left }: WaitFacts): string {
  if (load >= budget.ceiling) return `load ${round1(load)} over the ceiling ${budget.ceiling}`;
  if (ahead > 0 && left < free) return `${plural(ahead, 'job')} of higher priority queued first`;
  if (want !== null && free >= 1) return `${want} wanted, ${free} free (${used} of ${budget.slots} slots in use, load ${round1(load)})`;
  return `${used} of ${budget.slots} slots in use (load ${round1(load)}, ceiling ${budget.ceiling})`;
}

function waitUntil(jobs: readonly Job[], ahead: number): string {
  if (ahead > 0) return 'ask again when the queue moves';
  const newest = [...jobs].sort((a, b) => b.start - a.start)[0];
  return newest === undefined ? 'ask again in a minute (the load is not the kit\'s jobs)' : `ask again after the running ${newest.kind} ends`;
}
