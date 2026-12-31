// resident/event: one event, from a decoded request to its reply (review-2-go 1.4, 1.11, 2.9 to 2.13, 4.2). The judges of the table's
// rows for the event run at once on the pool; after the first exit 2 the rest get GRACE_MS more, and every refusal is returned in the
// table's order, never the order they arrived in. Recorders then run in turn: those of a PreToolUse call, a PostToolUse call or a Stop for
// every one (they record it, a refusal included), the rest only when nothing refused; a PostToolUse call's are not waited for (the reply goes first). A hook that has not answered by the client's deadline sends the whole event to the
// TypeScript path (KWB-216), named in the crash log; one that answers after that is logged `late`, its exit 2 counted by `logs`. The
// timing and event lines are written here, in one append, by this thread: workers only return `{hook, ms, code}`.
import { crashVerdict } from '../lib/crash-policy.mts';
import { CRASHES, REFUSALS, logCall, type HookRun } from '../lib/event-log.mts';
import { shortHash } from '../lib/hash.mts';
import { BUSY_END, BUSY_START, LOG, appendRotated, hookLogLine } from '../lib/hook-log.mts';
import { budgetOf, machineHost } from '../lib/governor-budget.mts';
import { noteEventGitState } from '../lib/git-state.mts';
import { hookRowsFor } from '../lib/hook-table.mts';
import { parseJson, toJson } from '../lib/json.mts';
import { readLayout } from '../lib/layout.mts';
import { asRecord, mergeOut } from '../lib/merge-out.mts';
import { PROTOCOL, overTime, type Reply, type WireRequest } from '../lib/proxy-wire.mts';
import { real } from '../lib/project.mts';
import { unreadRefusal, unreadRow } from '../lib/unread-writes.mts';
import { resolve } from 'node:path';
import { mayHaveWritten, type IndexThread } from './index.mts';
import type { Done, Job } from './messages.mts';
import type { Pool } from './pool.mts';
import type { StatusKeeper } from './status.mts';
import type { Env, HookEvent, HookTableRow } from '../lib/types.d.mts';

/** The events whose recorders run when a judge refused: the call or the stop happened, refused or not. A PostToolUse call has run
 *  by the time a hook complains of it (KWB-597: time-guard's full disk, and the source index was never brought up to date). */
const RECORDS_A_REFUSAL: ReadonlySet<string> = new Set(['PreToolUse', 'PostToolUse', 'Stop']);

/** Each project's busy window: open while the machine is past the governor's budget, and when it opened its calm. */
const BUSY = new Map<string, BusyState>();

export interface BusyState { busy: boolean; calmSince: number | null }

/** How long the load must stay under the budget before a busy window closes: the 5-minute load's span. One dip of the 1-minute load
 *  closed the window while the 5-minute load was near 30, and the pool waits of the next five minutes were charged to the pool (KWB-next). */
export const BUSY_CALM_MS = 5 * 60_000;

/** The load past which the machine is busy for doctor: half the governor's slots. At 7 to 8 on 18 cores (slots 10) other projects'
 *  runs slowed shape-law's finder from 37.3 to 48.8 ms on the same files and doctor charged it to the hooks (KWB-251). */
export const BUSY_SHARE = 0.5;
export const busyLine = (slots: number): number => slots * BUSY_SHARE;

/** The next busy state: past the budget opens (or holds) the window and ends any calm; under it, an open window closes only once the
 *  calm has lasted BUSY_CALM_MS. */
export function busyNext(prev: BusyState, load: number, slots: number, now: number): BusyState {
  if (load > slots) return { busy: true, calmSince: null };
  if (!prev.busy) return prev;
  const calmSince = prev.calmSince ?? now;
  return now - calmSince >= BUSY_CALM_MS ? { busy: false, calmSince: null } : { busy: true, calmSince };
}

/** A marker line when the machine's busy window opens or closes (busyNext), written before the event's own lines so the event lies
 *  inside the window it opens: doctor judges no hook and no pool wait in a machine others filled (KWB-next), as in a build. Past the
 *  governor's budget (the share its jobs may hold together), others have taken what it would give work: the load of 8 to 12 another
 *  project's builds hold on 18 cores sat under the ceiling (12.6) and the pool was charged for it. */
function busyMark(root: string, env: Env): string {
  const host = machineHost(env);
  const prev = BUSY.get(root) ?? { busy: false, calmSince: null };
  const next = busyNext(prev, host.load(), busyLine(budgetOf(host).slots), host.now());
  BUSY.set(root, next);
  if (next.busy === prev.busy) return '';
  return hookLogLine({ event: 'Load', hook: next.busy ? BUSY_START : BUSY_END, ms: 0, code: 0, tool: 'machine' });
}

/** After the first refusal, how long the other judges get to answer before the reply goes (review-2-go 2.9). */
export const GRACE_MS = 30;

export interface Served {
  /** The project's real path: the one this daemon serves. */
  project: string;
  table: readonly HookTableRow[];
  pool: Pool;
  index: Pick<IndexThread, 'stale'>;
  /** Hook events served, and when the last one arrived (the idle clock). */
  counts: { events: number; last: number; inflight: number };
  log: (line: string) => void;
  /** The TypeScript runner's file: started as `runner --git-state <checkout>` to keep the git facts (lib/git-state.mts). */
  runner: string;
  /** The status line's facts: every event is noted, so the status line is drawn from memory (W8.6). */
  status: StatusKeeper;
}

const fallback: Reply = { code: 0, stdout: '', stderr: '', fallback: 'ts' };
type Ran = Done & { queue: number };
const names = (rows: readonly HookTableRow[]): string[] => rows.map((r) => r.hook);

interface JudgePhase { ran: Map<string, Ran>; slow: string[] }

/** Every judge at once; resolves at the grace after the first refusal, at the deadline, or when all have answered. A judge that
 *  answers after that is handed to `late`. Only the deadline makes a judge `slow` (the event goes whole to the TypeScript path): at the
 *  grace the call is refused already, and a judge still running could only add a reason (KWB-next: a task's refused writes went to the
 *  TypeScript path whole, once-only and shape-law named 'over time' 131 times). */
function judgeAll(d: Served, judges: readonly HookTableRow[], job: (hook: string) => Job, deadline: number, late: (hook: string, done: Ran) => void): Promise<JudgePhase> {
  const ran = new Map<string, Ran>();
  const jobs = new Map(names(judges).map((h) => [h, job(h)]));
  return new Promise((resolve) => {
    let over = false;
    let grace: NodeJS.Timeout | undefined;
    const finish = (atDeadline: boolean): void => {
      over = true;
      clearTimeout(grace);
      clearTimeout(cutoff);
      const slow = atDeadline ? names(judges).filter((h) => !ran.has(h)) : [];
      d.pool.abandon(slow.flatMap((h) => jobs.get(h) ?? []));   // KWB-205: what a judge past the deadline started does not outlive it
      resolve({ ran, slow });
    };
    const cutoff = setTimeout(() => finish(true), Math.max(0, deadline - Date.now()));
    if (judges.length === 0) finish(false);
    for (const { hook } of judges) {
      void d.pool.run(jobs.get(hook) ?? job(hook)).then((done) => {
        if (over) { late(hook, done); return; }
        ran.set(hook, done);
        if (done.code === 2 && grace === undefined) grace = setTimeout(() => finish(false), GRACE_MS);
        if (ran.size === judges.length) finish(false);
      });
    }
  });
}

function lateLine(root: string, ev: HookEvent, hook: string, done: Done): void {
  const t = new Date().toISOString();
  appendRotated(root, LOG, hookLogLine({ event: ev.hook_event_name, hook, ms: done.ms, code: done.code, tool: ev.tool_name ?? ev.source }));
  if (done.code === 0) return;
  const id = shortHash(`${t}${hook}late`, 8);
  const line = toJson({ id, t, hook, code: done.code, reason: done.stderr, late: true, event: ev.hook_event_name, tool: ev.tool_name ?? ev.source, session: ev.session_id });
  appendRotated(root, done.code === 2 ? REFUSALS : CRASHES, `${line}\n`);
}

/** KWB-216: a hook past the deadline means the event is not judged whole, and a partial verdict (the others' answer plus a note) lets
 *  through a call that only the missing hook would refuse. The whole event goes to the TypeScript path, which judges every hook; the
 *  hooks that ran out of time are named in the crash log. */
function overDeadline(root: string, text: string, slow: readonly string[]): Reply {
  logCall(root, text, slow.map((hook): HookRun => ({ hook, ms: 0, code: 1, reason: `${overTime([hook])}\n` })), appendRotated, 0);
  return fallback;
}

/** One event: a reply, or the TypeScript path's (`fallback`) for another project's event or a protocol this daemon does not speak. */
export async function serveEvent(d: Served, request: WireRequest, stdin: Buffer, arrival: number): Promise<Reply> {
  if (request.v !== PROTOCOL) return fallback;
  const root = resolve(request.env.CLAUDE_PROJECT_DIR ?? request.cwd);
  if (real(root) !== d.project) return fallback;   // the request carries data only: it never chooses what this daemon loads (4.2)
  const picked = Date.now() - arrival;
  const text = stdin.toString('utf8');
  const ev: HookEvent = asRecord(parseJson(text)) ?? {};
  const rows = hookRowsFor(d.table, ev);
  const base = { projectDir: root, cwd: request.cwd, env: request.env, sessionPid: request.ppid, now: Date.now(), layout: readLayout(root) };
  const job = (hook: string): Job => ({ hook, event: ev, ctx: base });
  d.counts.events += 1;
  d.counts.last = Date.now();
  d.status.note(ev, request.ppid, d.counts.last);

  const judges = rows.filter((r) => r.role === 'judge');
  const phase = await judgeAll(d, judges, job, request.deadline, (hook, done) => lateLine(root, ev, hook, done));
  if (phase.slow.length > 0) return overDeadline(root, text, phase.slow);
  const refused = [...phase.ran.values()].some((r) => r.code === 2);

  // the recorders: in turn, and only while the client still waits. A refused PreToolUse call's record the refusal; a refused Stop is
  // a send-back that happened, and making-check-count counts exactly those (its limit never held while the daemon skipped it: KWB-next,
  // forty send-backs of one turn); a refused PostToolUse's record it, the call having run; a refused SubagentStop records nothing
  const record = rows.filter((r) => r.role === 'recorder' && (RECORDS_A_REFUSAL.has(ev.hook_event_name ?? '') || !refused));
  const skipped: string[] = [];
  if (ev.hook_event_name === 'PostToolUse') {
    // a Post recorder refuses nothing and the call has already happened: the reply does not wait for it (once-only-index took 120 to 148 ms
    // in a worktree). They run in turn, as before, and are logged when each ends, as a hook that answers after the reply is.
    // in turn: Post recorders run in table order, as the comment above says
    void (async () => { for (const { hook } of record) lateLine(root, ev, hook, await d.pool.run(job(hook))); })();
  } else {
    // in turn: serial hooks run in table order, each checked against the deadline before it starts
    for (const { hook } of record) {
      if (Date.now() >= request.deadline) { skipped.push(hook); continue; }
      phase.ran.set(hook, await d.pool.run(job(hook)));
    }
  }
  if (skipped.length > 0) return overDeadline(root, text, skipped);

  // the verdict, in table order: arrival order never shows in the reply
  const arrived = rows.filter((r) => phase.ran.has(r.hook)).map((r): HookRun & { reason: string; out: string; queue: number } => {
    const r2 = phase.ran.get(r.hook) as Ran;
    return { hook: r.hook, ms: r2.ms, code: r2.code, reason: r2.stderr, out: r2.stdout, queue: r2.queue };
  });
  const crash = crashVerdict(root, ev, arrived, Date.now());
  const judgedCode = arrived.some((h) => h.code === 2) || crash.code === 2 ? 2 : 0;
  const unread = judgedCode === 0 ? unreadRefusal(ev, root, request.env) : '';   // an inline program's unread write is refused
  const code = unread ? 2 : judgedCode;
  const outs = [...arrived.map((h) => h.out), crash.stdout].filter((s): s is string => Boolean(s));
  const reply: Reply = { code, stdout: mergeOut(outs), stderr: [...arrived.map((h) => h.reason), crash.stderr ?? '', unread].join('') };

  // the lines: one append for the hooks and the event, then the call's own logs
  const wall = Date.now() - arrival;
  const tool = ev.tool_name ?? ev.source;
  const queue = picked + Math.max(0, ...arrived.map((h) => h.queue));
  appendRotated(root, LOG, busyMark(root, request.env) + arrived.map((h) => hookLogLine({ event: ev.hook_event_name, hook: h.hook, ms: h.ms, code: h.code, tool })).join('')
    + hookLogLine({ event: ev.hook_event_name, hook: 'event', ms: wall, code, tool, queue, source: 'daemon' }));
  const ids = logCall(root, text, unread ? [...arrived, unreadRow(unread)] : arrived, appendRotated, wall);   // KWB-410: the refusal is logged
  if (ev.hook_event_name === 'PostToolUse' && mayHaveWritten(ev.tool_name)) d.index.stale();
  noteEventGitState(d.table, root, ev.cwd ?? request.cwd, request.env, d.runner); // the git facts of the next event: kept again, detached, when stale
  return ids ? { ...reply, stderr: `${reply.stderr}${ids}` } : reply;
}
