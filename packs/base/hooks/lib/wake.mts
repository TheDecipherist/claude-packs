// Whether a session that stops with agents running will be woken again (KWB-601). Claude Code's Stop event lists the work in
// flight (`background_tasks`) and the session's scheduled jobs (`session_crons`: CronCreate, ScheduleWakeup, /loop), each with
// `next_fire_at` in epoch milliseconds (read from a real 2.1.358 Stop event).
import { pendingIn, type PendingAgent } from './background-agents.mts';
import { readText } from './files.mts';
import type { HookContext, HookEvent } from './types.d.mts';

// A wake-up at most half an hour away, with a few minutes for the scheduler's own offset.
const WITHIN_MS = 35 * 60_000;

const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? v as Record<string, unknown> : {});
const list = (v: unknown): Record<string, unknown>[] | null => (Array.isArray(v) ? v.map(record) : null);

/** The agents running now: what the event lists, else (an older Claude Code) what the transcript says has not returned. */
export function agentsInFlight(event: HookEvent): PendingAgent[] {
  const tasks = list(event['background_tasks']);
  if (!tasks) return pendingIn(event.transcript_path);
  return tasks.filter((t) => t['type'] === 'subagent').map((t) => ({ id: String(t['id']), description: String(t['description'] ?? t['id']) }));
}

// A CronCreate call of this session that came back as an error: the tool is there to be refused, not to be had.
function cronRefused(path: string | undefined): boolean {
  const text = path ? readText(path) : null;
  if (!text) return false;
  const calls = new Set<string>();
  for (const raw of text.split('\n')) {
    if (!raw.includes('tool_use')) continue;
    let content: Record<string, unknown>[] | null = null;
    try { content = list(record(record(JSON.parse(raw))['message'])['content']); } catch { /* a torn last line */ }
    for (const b of content ?? []) {
      if (b['type'] === 'tool_use' && b['name'] === 'CronCreate') calls.add(String(b['id']));
      else if (b['is_error'] === true && calls.has(String(b['tool_use_id']))) return true;
    }
  }
  return false;
}

/** True when the turn may end with agents running and someone there: a wake-up is due soon, or none can be had (cron switched
 *  off; after one refusal, a Claude Code that lists no jobs or a CronCreate that was refused), so the lead is never trapped. */
export function mayStop(event: HookEvent, ctx: Pick<HookContext, 'env'>, now = Date.now()): boolean {
  if (ctx.env['CLAUDE_CODE_DISABLE_CRON']) return true;
  const jobs = list(event['session_crons']);
  if (jobs?.some((j) => typeof j['next_fire_at'] === 'number' && j['next_fire_at'] - now <= WITHIN_MS)) return true;
  return event.stop_hook_active === true && (!jobs || cronRefused(event.transcript_path));
}
