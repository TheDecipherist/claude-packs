// refusal-watch (SessionStart; KWB-607): learn-as-you-go reads only the bug logs, so a refusal met a hundred times never became a
// fix, and a hook judged wrong never became a KWB. Once a session it says which mistakes repeat, which wrong hooks no log entry
// names, and how many refusals wait for a verdict. It refuses nothing; lib/refusal-index reads only what is new.
//   node refusal-watch.mjs --selftest
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contextOf, isMain, runAsHook } from './lib/hook-log.mts';
import { toJson } from './lib/json.mts';
import { refresh, save } from './lib/refusal-index.mts';
import { report } from './lib/refusal-report.mts';
import { put, runHook, scratchProject, verdicts } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook, VerdictRow } from './lib/types.d.mts';
import { pass, say } from './lib/verdict.mts';

const TOLD = 50;   // the sessions remembered as told

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name !== 'SessionStart') return pass;
  const session = String(event.session_id ?? '');
  const index = refresh(ctx.projectDir);
  const said = index.told.includes(session) ? '' : report(ctx.projectDir, index);
  if (said) index.told = [...index.told, session].slice(-TOLD);
  save(ctx.projectDir, index);
  return said ? say({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: said } }) : pass;
};

/** A session started in a worktree is told of it as in the main checkout, and nothing is refused. */
export const worktreeCase: WorktreeCase = {
  steps: [{ label: 'a session starting in a worktree', want: 0, event: { hook_event_name: 'SessionStart', session_id: 'w', cwd: '{wt}' } }],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const dir = scratchProject({ 'CLAUDE.md': '- `code-shape`: short lines.\n' });
  const t = new Date().toISOString();
  const day = t.slice(0, 10);
  const row = (id: string, hook: string, reason: string): string => toJson({ id, t, hook, code: 2, reason });
  const log = join(dir, '.claude/logs/refusals.jsonl');
  const marks = join(dir, '.claude/logs/verdicts.jsonl');
  put(log, `${[1, 2, 3].map((n) => row(`a${n}`, 'code-shape', `BLOCKED by code-shape: line ${n} is 1${n}0 columns of code (limit 120).`)).join('\n')}\n`
    + `${row('b1', 'no-find', 'BLOCKED by no-find: `find` searches the disk')}\n`);
  put(marks, `${toJson({ id: 'b1', verdict: 'wrong' })}\n`);
  const at = (session: string): string => runHook(hookFile, dir, { hook_event_name: 'SessionStart', session_id: session }).stdout;
  const first = at('s1');
  const again = at('s1');
  put(join(dir, 'workflow-bugs.md'), `| KWB-9 | ${day} | no-find refused a listing | |\n`);
  const logged = at('s2');
  const ctx = contextOf({ projectDir: dir, cwd: dir });
  const cases: VerdictRow[] = [
    ['three refusals of one shape are reported', first.includes('3 times, code-shape: line N is N columns'), true],
    ['with the form: the line is there and does not hold', first.includes('already a line in CLAUDE.md'), true],
    ['one refusal is no repeat', first.includes('times, no-find'), false],
    ['a hook judged wrong with no entry is named', first.includes('no-find: 1 refusal(s) marked wrong'), true],
    ['the unjudged are counted, with the command that marks them', first.includes('3 refusal(s) of the last 7 days') && first.includes('logs mark a'), true],
    ['once a session', again, ''],
    ['another session is told, and a logged hook is left out', logged.includes('3 times') && !logged.includes('marked wrong ('), true],
    ['only a session start is told', hook({ hook_event_name: 'Stop' }, ctx) === pass, true],
  ];
  return verdicts('refusal-watch', cases);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'refusal-watch', hook, selftest);
