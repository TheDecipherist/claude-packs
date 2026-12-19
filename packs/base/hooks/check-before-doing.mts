// check-before-doing (PreToolUse; KWB-449): before a task starts, look in the one index of past bugs and fixes (lib/bug-index.mts).
// A task starts at three places: a `making:` line written into build.md (the making-line rule: the step's first write), an Agent brief
// (the hook cannot change the brief, so it prints the matches as context), and a work-order step, which is its making line too: the
// kit has no other hook at a step's start. The task's words are searched; the closest matches are printed with their fix and their
// prevention, and which of them the installed kit already holds (never apply those again) and which only a newer kit does (update
// first). Quiet when nothing scores past the threshold, and when the step or brief already cites what it was shown ("checked: ...").
// A judge on the hook contract: it refuses nothing and writes nothing in the project; the index is cached, read once per call.
import { fileURLToPath } from 'node:url';
import { describe } from './lib/bug-say.mts';
import { loadIndex, search } from './lib/bug-index.mts';
import { REPEAT_TASK, OTHER_TASK, plantWorld } from './lib/bug-selftest.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { runHook, snapshot, verdicts, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook, HookEvent } from './lib/types.d.mts';
import { pass, say } from './lib/verdict.mts';
import { basename, join } from 'node:path';

const AGENTS: ReadonlySet<string> = new Set(['Agent', 'Task']);
const WRITES: ReadonlySet<string> = new Set(['Write', 'Edit', 'MultiEdit']);
const CITED = /\bchecked:/i;

/** The text a write adds: a Write's content, an Edit's new text, each of a MultiEdit's. */
function added(event: HookEvent): string {
  const i = event.tool_input ?? {};
  const edits = Array.isArray(i['edits']) ? (i['edits'] as { new_string?: unknown }[]).map((e) => String(e.new_string ?? '')) : [];
  return [String(i['content'] ?? ''), String(i['new_string'] ?? ''), ...edits].join('\n');
}

/** The task's words, or '' when this call starts none: an Agent brief, or the making line a write adds to the step log. */
export function taskOf(event: HookEvent, buildFile: string): string {
  const i = event.tool_input ?? {};
  if (AGENTS.has(event.tool_name ?? '')) return `${String(i['description'] ?? '')} ${String(i['prompt'] ?? '')}`.slice(0, 4000);
  if (WRITES.has(event.tool_name ?? '') && basename(String(i['file_path'] ?? '')) === buildFile) {
    return [...added(event).matchAll(/\bmaking:\s*([^;\n]*)/g)].map((m) => m[1] ?? '').join(' ');   // what is made, not the line's concepts and reuse
  }
  return '';
}

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name !== 'PreToolUse') return pass;
  const task = taskOf(event, ctx.layout.files?.['build'] ?? 'build.md');
  if (task.trim().length < 12 || CITED.test(`${task} ${added(event)}`)) return pass;
  const index = loadIndex(ctx.projectDir, ctx.layout, ctx.env);
  const found = search(index, task, { limit: 4 });
  if (!found.length) return pass;
  const text = `check-before-doing: past bugs and fixes that look like this task (${index.entries.length} entries, threshold ${index.threshold}):\n` +
    `${found.map((m) => describe(m, ctx.projectDir, ctx.env)).join('\n')}\n` +
    'Read them before the first write. A fix the installed kit holds is done: never apply it again. Cite what you were shown in the step or the brief: `checked: <ids> apply; none apply`.';
  return say({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: text } });
};

/** An Agent brief started from a worktree is looked up as in the main checkout: it never refuses. */
export const worktreeCase: WorktreeCase = {
  steps: [{ label: 'an Agent brief from the worktree', want: 0, event: { hook_event_name: 'PreToolUse', tool_name: 'Agent', cwd: '{wt}',
    tool_input: { description: 'unpack firmware', prompt: 'unpack the XT firmware into the worktree' } } }],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const rows: [string, unknown, unknown][] = [];
  for (const lock of ['fix', 'old'] as const) {
    const w = plantWorld(lock);
    const before = snapshot(w.dir);
    const fire = (tool_name: string, tool_input: Record<string, unknown>): string => runHook(hookFile, w.dir, { hook_event_name: 'PreToolUse', tool_name, tool_input, cwd: w.dir }, [], w.env).stdout;
    const brief = fire('Agent', { description: 'unpack firmware', prompt: `${REPEAT_TASK}, then list the modules.` });
    rows.push([`${lock}: a brief that repeats a fault is shown it`, /vsynthgt\/KF-1611/.test(brief), true]);
    rows.push([`${lock}: a fix nothing prevents says so`, /prevention: open\. Nothing prevents it yet/.test(brief), true]);
    const making = fire('Edit', { file_path: join(w.dir, 'build.md'), old_string: 'x', new_string: `making: ${REPEAT_TASK}; concepts: none; reuse: none` });
    rows.push([`${lock}: a making line is checked the same way`, /vsynthgt\/KF-1611/.test(making), true]);
    const kit = fire('Agent', { description: 'convert', prompt: 'follow the converter log with tail -f as a background job and wait for its completion notice, which never comes because the job never ends' });
    rows.push([`${lock}: a kit-prevented fault names the kit's fix`, kit.includes(`kit: ends-by-itself @ ${w.fix.slice(0, 8)}`), true]);
    rows.push([lock === 'fix' ? 'the kit has the fix: never apply it again' : 'the kit is older than the fix: update the kit first',
      lock === 'fix' ? kit.includes('do not apply the fix again') : /update the kit/.test(kit) && !kit.includes('do not apply the fix again'), true]);
    rows.push([`${lock}: a brief that cites what it was shown is not told again`, fire('Agent', { prompt: `${REPEAT_TASK}. checked: KF-1611 applies` }), '']);
    rows.push([`${lock}: a task that repeats nothing says nothing`, fire('Agent', { description: 'rename', prompt: OTHER_TASK }), '']);
    rows.push([`${lock}: another tool starts no task`, fire('Bash', { command: REPEAT_TASK }), '']);
    rows.push([`${lock}: a making line in another file starts no task`, fire('Edit', { file_path: join(w.dir, 'notes.md'), new_string: `making: ${REPEAT_TASK}` }), '']);
    rows.push([`${lock}: a judge writes no file in the project (the write trap)`, writtenSince(w.dir, before).join(','), '']);
  }
  return verdicts('check-before-doing', rows as never);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'check-before-doing', hook, selftest);
