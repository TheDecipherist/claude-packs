// Stop, with agents started in the background still running, two ways a turn must not simply end.
// Nobody there (`claude -p`, a work order): the session ends when its lead ends its turn, and every background agent is stopped
// with it (KWB-124: four agents stopped mid-work, two with work uncommitted). A background start passes; the end of the turn is
// refused while one has not returned (the transcript says which, lib/background-agents.mts), also when the Stop hook is already
// active: a turn never ends on a pending agent (KWB-199).
// Someone there: the agents live on, but a lead that ends its turn does nothing until spoken to, and a user who has gone to bed
// says nothing for hours (KWB-601: seven hours unmerged, one agent stalled for 2.5). The turn ends only once a job that wakes
// the session within half an hour is scheduled (lib/wake.mts).
// Unattended means CLAUDE_PACKS_UNATTENDED=1 (a work order's run.sh sets it), or the nearest claude among the session's parent
// processes is a `claude -p` / `claude --print`. CLAUDE_PACKS_UNATTENDED=0 says someone is there, and the parents are not read.
// A judge on the hook contract (typescript order W4): the environment and the session's process come from the event's context
// (`ctx.env`, `ctx.sessionPid`), never from this process, so a resident runner reads its caller's, not its own.
import { spawnSync } from 'node:child_process';
import { chmodSync } from 'node:fs';
import { join } from 'node:path';
import { pendingIn, type PendingAgent } from './lib/background-agents.mts';
import { agentsInFlight, mayStop } from './lib/wake.mts';
import { printSession, unattended } from './lib/unattended.mts';
import { contextOf, isMain, runAsHook } from './lib/hook-log.mts';
import { toJson } from './lib/json.mts';
import { put, scratchProject, snapshot, verdicts, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook, HookEvent, VerdictRow } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { fileURLToPath } from 'node:url';

const names = (agents: PendingAgent[]): string => agents.map((a) => `"${a.description}"`).join(', ');

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name !== 'Stop') return pass;
  if (unattended(ctx)) {
    const pending = pendingIn(event.transcript_path);
    return pending.length ? refuse(
      'BLOCKED by agents-held: this session runs with nobody there, and it ends when its turn ends: an agent still running in the '
      + 'background is stopped with it, mid-work (KWB-124). Still running: ' + names(pending)
      + '. Keep working with short calls of your own (merge, read, start the next item) until each one\'s notification arrives, '
      + 'or wait for them in the foreground; end the turn when none is left.',
    ) : pass;
  }
  const running = agentsInFlight(event);
  return running.length && !mayStop(event, ctx) ? refuse(
    'BLOCKED by agents-held: agents are still running (' + names(running) + ') and nothing will wake this session: if the user has '
    + 'left, nobody merges their work, fills a free slot or sees a stalled one (KWB-601). Keep the turn open with work of your own, '
    + 'or schedule a wake-up and end the turn: load CronCreate (ToolSearch "select:CronCreate,CronDelete") and create a job with '
    + 'cron "7,27,47 * * * *", recurring true, and as its prompt: "Wake-up for running agents: merge each finished one\'s work, '
    + 'start the next ready item in each free slot, check any agent with no commit or push in 45 minutes. When none is running and '
    + 'no work is ready, delete this job with CronDelete." A wake-up due within 35 minutes lets the turn end.',
  ) : pass;
};

/** A Stop with nothing pending passes in a worktree; the unattended refusal needs the environment said, which a case as data
 *  cannot set (worktree-cases-commands.mjs keeps that step). */
export const worktreeCase: WorktreeCase = {
  files: { '{wt}/done.jsonl': `${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'w1', name: 'Agent', input: { run_in_background: false } }] } })}\n` },
  steps: [
    { label: 'a Stop with only a foreground agent in the worktree', event: { hook_event_name: 'Stop', transcript_path: '{wt}/done.jsonl', cwd: '{wt}' }, want: 0 },
    { label: 'a background start in the worktree', event: { tool_name: 'Agent', tool_input: { prompt: 'x', run_in_background: true }, cwd: '{wt}' }, want: 0 },
  ],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const dir = scratchProject({ 'src/a.ts': 'a\n' });
  const agent = (input: Record<string, unknown>): HookEvent => ({ hook_event_name: 'PreToolUse', tool_name: 'Agent', tool_input: { description: 'W3 part', prompt: 'Read the brief.', ...input } });
  // a transcript line: a launch, its acknowledgement and a return, as Claude Code writes them (lib/background-agents.mts)
  const launch = (id: string, background: boolean, tool = 'Agent'): string => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name: tool, input: { description: `part ${id}`, run_in_background: background, prompt: 'x' } }] } });
  const ack = (id: string): string => JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content: [{ type: 'text', text: 'Async agent launched successfully.' }] }] } });
  const back = (id: string): string => JSON.stringify({ type: 'queue-operation', content: `<task-notification>\n<tool-use-id>${id}</tool-use-id>\n<status>completed</status>\n</task-notification>` });
  const transcript = (name: string, ...lines: string[]): string => { const f = join(dir, name); put(f, `${lines.join('\n')}\n`); return f; };
  const pendingFile = transcript('pending.jsonl', launch('t1', true), ack('t1'));
  const stop = (file: string, extra: Record<string, unknown> = {}): HookEvent => ({ hook_event_name: 'Stop', transcript_path: file, ...extra });
  // the environment said in the event's context, as the runner builds it
  const as = (said: string, payload: HookEvent): number => {
    const ctx = contextOf({ projectDir: dir, cwd: dir, env: { CLAUDE_PROJECT_DIR: dir, CLAUDE_PACKS_UNATTENDED: said } });
    const verdict = hook(payload, ctx);
    return verdict instanceof Promise ? 1 : verdict.code;
  };
  // the parents read for real: the hook run by a stand-in `claude -p`, with nothing said in the environment
  put(join(dir, 'bin/claude'), `#!/bin/sh\n"${process.execPath}" "${hookFile}"\n`);
  chmodSync(join(dir, 'bin/claude'), 0o755);
  // an interactive session started from a print session (a run's lead started from a `claude -p`): its own parent decides (KWB-130)
  put(join(dir, 'outer/claude'), `#!/bin/sh\n"${join(dir, 'bin/claude')}" --resume x\n`);
  chmodSync(join(dir, 'outer/claude'), 0o755);
  const env: Record<string, string | undefined> = { ...contextOf().env, CLAUDE_PROJECT_DIR: dir };
  delete env['CLAUDE_PACKS_UNATTENDED'];
  const underPrint = (flag: string, bin = 'bin'): number | null => spawnSync('sh', ['-c', `"${join(dir, bin, 'claude')}" ${flag} x`], {
    cwd: dir, env, encoding: 'utf8', input: JSON.stringify(stop(pendingFile)),
  }).status;
  const t1 = transcript('task.jsonl', launch('t2', true, 'Task'));
  const t2 = transcript('two.jsonl', launch('a', true), ack('a'), launch('b', true), ack('b'), back('a'));
  const t3 = transcript('done.jsonl', launch('t3', true), ack('t3'), back('t3'));
  const t4 = transcript('result.jsonl', launch('t4', true), JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't4', content: 'DONE' }] } }));
  const t5 = transcript('fg.jsonl', launch('t5', false));
  // Someone there (KWB-601): the Stop event as Claude Code sends it, with the agents in flight and the jobs that will wake it
  const running = [{ id: 'a1', type: 'subagent', status: 'running', description: 'W3 part' }];
  const due = (minutes: number): Record<string, unknown>[] => [{ id: 'c1', schedule: '7,27,47 * * * *', recurring: true, prompt: 'x', next_fire_at: Date.now() + minutes * 60_000 }];
  const there = (extra: Record<string, unknown>, file = pendingFile): number => as('0', stop(file, { background_tasks: running, session_crons: [], ...extra }));
  const cronOff = (payload: HookEvent): number => {
    const verdict = hook(payload, contextOf({ projectDir: dir, cwd: dir, env: { CLAUDE_PROJECT_DIR: dir, CLAUDE_PACKS_UNATTENDED: '0', CLAUDE_CODE_DISABLE_CRON: '1' } }));
    return verdict instanceof Promise ? 1 : verdict.code;
  };
  const noCron = transcript('nocron.jsonl', launch('n1', true), ack('n1'), toJson({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'k1', name: 'CronCreate', input: {} }] } }), toJson({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'k1', is_error: true, content: 'refused' }] } }));
  const before = snapshot(dir);   // the project as the judge finds it: the rows below must leave it as it is
  const cases: VerdictRow[] = [
    ['a pending background agent at Stop under a claude -p parent', underPrint('-p'), 2],
    ['a pending background agent at Stop under an interactive claude parent, no wake-up', underPrint('--resume'), 2],
    ['an interactive claude under a claude -p: the nearer one decides (refused for the wake-up)', underPrint('-p', 'outer'), 2],
    ['a pending background agent at Stop in an unattended run', as('1', stop(pendingFile)), 2],
    ['a pending background Task at Stop in an unattended run', as('1', stop(t1)), 2],
    ['the same with the Stop hook already active: never ends on a pending agent', as('1', stop(pendingFile, { stop_hook_active: true })), 2],
    ['one returned, one still pending', as('1', stop(t2)), 2],
    ['a returned background agent at Stop', as('1', stop(t3)), 0],
    ['a background agent whose result came back', as('1', stop(t4)), 0],
    ['a foreground agent never counts', as('1', stop(t5)), 0],
    ['no transcript to read', as('1', stop(join(dir, 'missing.jsonl'))), 0],
    ['someone there, an agent running and no wake-up', there({}), 2],
    ['the same with the Stop hook already active', there({ stop_hook_active: true }), 2],
    ['a wake-up due in 20 minutes lets the turn end', there({ session_crons: due(20) }), 0],
    ['a wake-up hours away does not', there({ session_crons: due(180) }), 2],
    ['no agent in flight, whatever the transcript says', there({ background_tasks: [] }), 0],
    ['a running shell is no agent', there({ background_tasks: [{ id: 'b', type: 'shell', status: 'running' }] }), 0],
    ['a Claude Code that sends neither list is refused once', as('0', stop(pendingFile)), 2],
    ['and then let through', as('0', stop(pendingFile, { stop_hook_active: true })), 0],
    ['CronCreate refused: not trapped', there({ stop_hook_active: true }, noCron), 0],
    ['a background start in an unattended run passes', as('1', agent({ run_in_background: true })), 0],
    ['a background Task start in an unattended run passes', as('1', { ...agent({ run_in_background: true }), tool_name: 'Task' }), 0],
    ['a foreground agent in an unattended run', as('1', agent({})), 0],
    ['claude -p is a print session', printSession('claude -p Run docs/workorders/rebuild/PROMPT.md --verbose'), true],
    ['claude --print by its path', printSession('/usr/local/bin/claude --print hi'), true],
    ['node running claude -p', printSession('node /home/u/.nvm/bin/claude -p x'), true],
    ['an interactive claude', printSession('claude --dangerously-skip-permissions --resume'), false],
    ['-p of another program', printSession('vim -p a b'), false],
    ['cron switched off: no wake-up can be asked for', cronOff(stop(pendingFile, { background_tasks: running, session_crons: [] })), 0],
    ['a judge writes no file (the write trap)', writtenSince(dir, before).join(','), ''],
  ];
  return verdicts('agents-held', cases);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'agents-held', hook, selftest);
