// governor-route (typescript order W8.8 item 4): everything heavy runs through the load governor, also what did not ask.
//   PreToolUse Bash      a heavy command (the table in lib/heavy-commands.mts: builds, test runs, fuzzers, installs, the soak and
//                        replay scripts, and a Python script that runs a batch of its own, KWB-636) is rewritten through `.claude/tools/governed.mjs` by `updatedInput`, so it waits for its slots
//                        and runs with the concurrency it was granted. Claude Code checks its permission rules against the rewritten
//                        command; no permissionDecision is given, so the user's own rules still decide. A light command, a command
//                        already governed and a pipe whose heavy part is not first are left alone.
//                        A queue tool (buildq, governed, load) of a worktree on an older kit is swapped for the main
//                        checkout's newer one (lib/queue-tool.mts, KWB-694).
//   PreToolUse Agent     an agent's start holds one slot (lib/governor-agents.mts), waiting for one when the budget is full, and is
//                        refused with the governor's answer when none comes in time.
//   SubagentStop         the session's oldest agent slot is freed.
// The governor's state is the machine's (the user's cache folder), never the project's: this hook writes nothing in the project.
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { readText } from './lib/files.mts';
import { agentSlot, AGENT_WAIT_MS, freeAgentSlot } from './lib/governor-agents.mts';
import { machineHost } from './lib/governor.mts';
import { routeCommand } from './lib/heavy-commands.mts';
import type { DeclaredHeavy } from './lib/heavy-commands.mts';
import { readLayout } from './lib/layout.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { claudeRoot } from './lib/project.mts';
import { newerQueueTool, swapQueueTools } from './lib/queue-tool.mts';
import { bashStep } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook, HookContext, HookEvent, Verdict } from './lib/types.d.mts';
import { pass, refuse, say } from './lib/verdict.mts';

const TOOL = join('.claude', 'tools', 'governed.mjs');
const AGENT_TOOLS = new Set(['Agent', 'Task']);

/** The installed `governed` the rewrite runs: the checkout's own (a worktree's), else the project's; null when neither has it. */
function governedTool(ctx: HookContext): string | null {
  for (const root of [claudeRoot(ctx.projectDir, ctx.cwd, ctx.cwd), ctx.projectDir]) {
    const tool = join(root, TOOL);
    if (existsSync(tool)) return newerQueueTool(tool) ?? tool;
  }
  return null;
}

/** The project's own heavy scripts, from layout.json `guards.governor.heavy`: each a script path and the slots it wants. */
function declaredHeavy(root: string): DeclaredHeavy[] {
  const list = readLayout(root).guards?.['governor'];
  const heavy = typeof list === 'object' && list !== null ? (list as { heavy?: unknown }).heavy : null;
  if (!Array.isArray(heavy)) return [];
  return heavy.filter((d): d is DeclaredHeavy => typeof d?.script === 'string' && Number.isInteger(d?.want) && d.want > 0);
}

/** The Bash call with its heavy parts put through `governed`, or nothing to say. */
function route(event: HookEvent, ctx: HookContext): Verdict {
  const input = event.tool_input ?? {};
  const command = typeof input['command'] === 'string' ? input['command'] : '';
  const cwd = event.cwd ?? ctx.cwd;
  const swapped = command === '' ? null : swapQueueTools(command, cwd, ctx.env['HOME'] ?? homedir());
  const line = swapped ?? command;
  const tool = line === '' ? null : governedTool(ctx);
  const routed = (tool === null ? null : routeCommand(line, tool, declaredHeavy(ctx.projectDir),
    (dir, script) => readText(resolve(cwd, dir, script)))) ?? swapped;
  if (routed === null) return pass;
  return say({ hookSpecificOutput: { hookEventName: 'PreToolUse', updatedInput: { ...input, command: routed } } });
}

const priorityOf = (env: HookContext['env']): number | undefined => {
  const p = Number(env['CLAUDE_PACKS_PRIORITY']);
  return env['CLAUDE_PACKS_PRIORITY'] && p >= 0 && p <= 1 ? p : undefined;
};

/** An agent's start: its slot, or a refusal with the governor's answer. */
function startAgent(event: HookEvent, ctx: HookContext): Verdict {
  // a test plants a short wait; every real start waits AGENT_WAIT_MS
  const planted = ctx.env['CLAUDE_PACKS_AGENT_WAIT_MS'];
  const waitMs = planted && Number(planted) >= 0 ? Number(planted) : AGENT_WAIT_MS;
  const slot = agentSlot(machineHost(ctx.env), { sessionPid: ctx.sessionPid, project: ctx.projectDir, priority: priorityOf(ctx.env),
    toolUseId: typeof event['tool_use_id'] === 'string' ? event['tool_use_id'] : '', waitMs });
  if (slot.ok) return pass;
  return refuse(`BLOCKED by governor-route: no slot for another agent after ${Math.round(waitMs / 1000)} s (${slot.line}). The machine's `
    + 'budget is full: start this agent again when one of the running agents or jobs has ended (`node .claude/tools/load.mjs ask --for agent` says when).');
}

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name === 'SubagentStop') { freeAgentSlot(machineHost(ctx.env), ctx.sessionPid); return pass; }
  if (event.tool_name === 'Bash') return route(event, ctx);
  if (AGENT_TOOLS.has(event.tool_name ?? '')) return startAgent(event, ctx);
  return pass;
};

/** A heavy command is routed from a worktree as from the main checkout (exit 0 with the rewrite), a light one passes. */
export const worktreeCase: WorktreeCase = {
  steps: [
    bashStep('a test run after a cd into the worktree', 'cd {wt} && npm test', 0),
    bashStep('a build in the main checkout', 'cd {here} && cmake --build build', 0),
    bashStep('a light command in the worktree', 'cd {wt} && ls', 0),
  ],
};

const selftest = async (): Promise<number> => (await import('./lib/governor-route-selftest.mts')).selftest();

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'governor-route', hook, selftest);
