// fast-form-owed (Stop; KWB-644, KWB-645): a turn ends only when every call that ran past five minutes, and every measurement run
// again over unchanged inputs, is named in a bug entry with its fast form or its cache key. time-guard and `governed` keep the
// rows (lib/slow-calls.mts). It never loops: after one send-back the next end of the same turn passes.
//   node fast-form-owed.mjs --selftest
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { asRecord, parseJson } from './lib/json.mts';
import { put, runHook, scratchProject, verdicts } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import { LOG, asks, idOf, noteRun, owed } from './lib/slow-calls.mts';
import type { Hook } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { readText } from './lib/files.mts';

const SHOWN = 8;

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name !== 'Stop' || event.stop_hook_active === true) return pass;
  const root = ctx.projectDir.replace(/\/\.claude\/worktrees\/[^/]+(?:\/.*)?$/, '');
  const open = owed(root);
  if (!open.length) return pass;
  return refuse(`BLOCKED by fast-form-owed: ${open.length} run(s) owe a bug entry:\n${open.slice(0, SHOWN).map((r) => `  ${asks(r)}`).join('\n')}\n` +
    'Log each in bugs.md or workflow-bugs.md, naming its id, with the fast form or the cache key (and fix it, or say [deferred] why).\n');
};

export const worktreeCase: WorktreeCase = {
  steps: [{ label: 'a Stop in the worktree with nothing long', event: { hook_event_name: 'Stop', cwd: '{wt}' }, want: 0 }],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const dir = scratchProject({ 'bugs.md': '# bugs\n', 'tools/judge.py': 'x\n' });
  const stop = (more: Record<string, unknown> = {}): number | null => runHook(hookFile, dir, { hook_event_name: 'Stop', ...more }).status;
  const quick = noteRun(dir, { command: 'ctest -R editor', seconds: 200, inputs: '' });
  const before = stop();
  noteRun(dir, { command: 'ctest -R editor.reach', seconds: 3660, inputs: '' });
  const slow = stop();
  const again = stop({ stop_hook_active: true });
  put(join(dir, 'bugs.md'), `# bugs\n- B-1 ${idOf('ctest -R editor.reach')}: the fast form is one page\n`);
  const named = stop();
  noteRun(dir, { command: 'ctest -R editor.pages', seconds: 3660, inputs: '' });
  put(join(dir, '.claude/worktrees/agent/.git'), 'gitdir: elsewhere\n');
  put(join(dir, '.claude/worktrees/agent/workflow-bugs.md'), `- WB-2 ${idOf('ctest -R editor.pages')}: one page is the fast form\n`);
  const elsewhere = stop();
  noteRun(dir, { command: 'python3 tools/judge.py', seconds: 90, inputs: 'aaaa' });
  const once = stop();
  noteRun(dir, { command: 'cd /x && python3 tools/judge.py', seconds: 90, inputs: 'bbbb' });
  const changed = stop();
  noteRun(dir, { command: 'python3 tools/judge.py', seconds: 90, inputs: 'aaaa' });
  const repeat = stop();
  const last = asRecord(parseJson((readText(join(dir, LOG)) ?? '').trim().split('\n').at(-1) ?? ''));
  return verdicts('fast-form-owed', [
    ['KWB-661: an entry in a worktree\'s log answers it', elsewhere, 0],
    ['a short run is not kept', quick === null, true],
    ['with nothing long the turn ends', before, 0],
    ['KWB-644: a run past five minutes sends the turn back', slow, 2],
    ['and only once in one turn', again, 0],
    ['named in a bug entry it is answered', named, 0],
    ['a measurement run once is free', once, 0],
    ['and again over changed inputs', changed, 0],
    ['KWB-645: again over the same inputs it is flagged', repeat, 2],
    ['as a repeat', String(last?.['why']), 'repeat'],
  ]);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'fast-form-owed', hook, selftest);
