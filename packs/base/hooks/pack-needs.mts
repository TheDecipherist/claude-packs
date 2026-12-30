// pack-needs: a project is told which pack its own files call for, instead of working without its laws until someone notices (a synth
// was set up by a hand-picked list and ran with none of its gates, KWB-613). It says, never refuses. At a session's start: each pack
// the tree calls for, and each installed gate with no first report. Before a write: a pack the new path calls for, once a session.
// On a prompt: a pack its words name, as a question for the user. `kit.mjs decline <pack> "<why>"` ends it for that pack.
//   node pack-needs.mjs --selftest
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { ensureDir, put } from './lib/files.mts';
import { readJson, toJson, writeJson } from './lib/json.mts';
import { CATALOG } from './lib/needs-catalog.mts';
import { asked, callsFor, demanded, projectOf, waiting } from './lib/needs.mts';
import type { Needed } from './lib/needs.mts';
import { checkoutRoot, claudeRoot } from './lib/project.mts';
import { runHook, scratchProject, verdicts } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook, VerdictRow } from './lib/types.d.mts';
import { pass, say } from './lib/verdict.mts';
import { writesOf } from './lib/writes.mts';

const STATE = join('.claude', 'state', 'pack-needs.json');
const ADD = 'Add it with `node .claude/tools/kit.mjs add <pack>`, or decline it with `node .claude/tools/kit.mjs decline <pack> "<why>"`.';

const listed = (needed: readonly Needed[]): string => needed.map((n) => `- ${n.pack}: ${n.why}`).join('\n');

/** The packs not yet said in this session, and remembers them. */
function unsaid(root: string, session: string, needed: readonly Needed[]): Needed[] {
  const state = readJson<Record<string, string[]>>(join(root, STATE)) ?? {};
  const said = new Set(state[session] ?? []);
  const fresh = needed.filter((n) => !said.has(n.pack));
  if (fresh.length) {
    ensureDir(join(root, '.claude', 'state'));
    writeJson(join(root, STATE), { [session]: [...said, ...fresh.map((n) => n.pack)] });
  }
  return fresh;
}

const context = (event: string, text: string) => say({ hookSpecificOutput: { hookEventName: event, additionalContext: text } });

export const hook: Hook = (event, ctx) => {
  const name = event.hook_event_name ?? '';
  const session = String(event.session_id ?? '');
  if (name === 'SessionStart') {
    const project = projectOf(claudeRoot(ctx.projectDir, join(ctx.cwd, 'at-the-session'), ctx.cwd), CATALOG);
    const need = demanded(project, CATALOG);
    const late = waiting(project, CATALOG);
    const text = [need.length ? `pack-needs: this project's files call for pack(s) it does not have.\n${listed(need)}\n${ADD}` : '',
      late.length ? `pack-needs: installed gates with no first report yet:\n${late.map((l) => `- ${l}`).join('\n')}` : ''].filter(Boolean).join('\n');
    return text ? context(name, text) : pass;
  }
  if (name === 'UserPromptSubmit') {
    const project = projectOf(claudeRoot(ctx.projectDir, join(ctx.cwd, 'at-the-session'), ctx.cwd), CATALOG);
    const need = unsaid(project.root, session, asked(project, CATALOG, String(event.prompt ?? '')));
    return need.length ? context(name, `pack-needs: this may want a pack the project does not have. Ask the user; do not add it unasked.\n${listed(need)}\n${ADD}`) : pass;
  }
  if (name === 'PreToolUse') {
    const need: Needed[] = [];
    for (const w of writesOf(event, ctx.cwd, ctx.env)) {
      const root = checkoutRoot(ctx.projectDir, w.path, ctx.cwd);
      const project = projectOf(claudeRoot(ctx.projectDir, w.path, ctx.cwd), CATALOG);
      need.push(...unsaid(project.root, session, callsFor(project, CATALOG, relative(root, w.path).replace(/\\/g, '/'))));
    }
    return need.length ? context(name, `pack-needs: this write calls for a pack the project does not have.\n${listed(need)}\n${ADD}`) : pass;
  }
  return pass;
};

/** A session's start in the worktree and in the main checkout of a project with nothing that calls for a pack passes. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a session start in the worktree', event: { hook_event_name: 'SessionStart', session_id: 'wt', cwd: '{wt}' }, want: 0 },
    { label: 'a session start in the main checkout', event: { hook_event_name: 'SessionStart', session_id: 'wt', cwd: '{here}' }, want: 0 },
  ],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const dir = scratchProject({ 'README.md': '# x\n' }, { configuration: 'node' });
  put(join(dir, '.claude', 'claude-packs.lock.json'), toJson({ packs: [] }));
  const said = (event: Record<string, unknown>): number => (runHook(hookFile, dir, { session_id: 's1', ...event }).stdout ?? '').includes('pack-needs') ? 1 : 0;
  const write = (path: string) => ({ hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: join(dir, path), content: 'x\n' } });
  const prompt = (words: string) => ({ hook_event_name: 'UserPromptSubmit', prompt: words });
  const rows: VerdictRow[] = [
    ['a write that calls for no pack', said(write('notes.txt')), 0],
    ['the first Python file about to be written names the pack', said(write('tool.py')), 1],
    ['it is said once a session', said(write('other.py')), 0],
    ['words only ask', said(prompt('store it in MongoDB')), 1],
    ['plain words ask nothing', said(prompt('fix the typo')), 0],
  ];
  return verdicts('pack-needs', rows);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'pack-needs', hook, selftest);
