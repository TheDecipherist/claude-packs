// handover-gate: the user is told a build is ready to test only with a fresh handover report (KWB-624: builds were handed over stale,
// unsigned, or without the firmware path, and the user found it). A Stop hook for a plug-in project (layout.json "handover" or
// guards.instrument): a reply that hands a build over is sent back unless .claude/state/handover.json is green at HEAD.
//   node handover-gate.mjs --selftest
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { gitRun } from './lib/git-run.mts';
import { readJson, toJson } from './lib/json.mts';
import { put } from './lib/files.mts';
import { claudeRoot } from './lib/project.mts';
import { runHook, scratchProject, verdicts } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import { lastTurn } from './lib/turn.mts';
import type { Hook, VerdictRow } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';

const HANDS_OVER = /\b(?:ready (?:for you )?(?:to|for) (?:test|try|open|check)(?:ing)?|you can (?:now )?(?:open|test|try) (?:it|the (?:build|app|standalone|plug-?in))|(?:open|launch) (?:it|the (?:build|app|standalone|plug-?in)) (?:now )?and (?:test|try))\b/i;
const REPORT = join('.claude', 'state', 'handover.json');

/** What the reply says outside code and quotes: a command or a quoted rule hands nothing over. */
const prose = (text: string): string => text.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ').replace(/"[^"\n]*"/g, ' ');

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name !== 'Stop' || event.stop_hook_active === true) return pass;
  const reply = event.last_assistant_message ?? (event.transcript_path ? lastTurn(event.transcript_path).text : '');
  if (!HANDS_OVER.test(prose(reply))) return pass;
  const root = claudeRoot(ctx.projectDir, join(ctx.cwd, 'here'), ctx.cwd);
  const layout = readJson<{ handover?: unknown; guards?: { instrument?: unknown } }>(join(root, '.claude', 'layout.json'));
  if (!layout?.handover && !layout?.guards?.instrument) return pass;
  const report = readJson<{ head?: string; ok?: boolean }>(join(root, REPORT));
  const head = gitRun(['rev-parse', 'HEAD'], { cwd: root, env: ctx.env, timeoutMs: 10_000 }).stdout.trim();
  if (report?.ok === true && report.head === head) return pass;
  return refuse('BLOCKED by handover-gate: the reply hands a build over with no green handover report for this commit '
    + `(${report ? (report.head === head ? 'the last one is red' : 'the last one is of another commit') : 'there is none'}). `
    + 'Run `node .claude/tools/handover.mjs`, fix what it finds, then say the build is ready; or say what is not proved.');
};

/** A Stop with no handover in the reply passes, in the worktree and in the main checkout. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a Stop in the worktree, nothing handed over', event: { hook_event_name: 'Stop', session_id: 'wt', cwd: '{wt}', last_assistant_message: 'Done.' }, want: 0 },
    { label: 'a Stop in the main checkout, nothing handed over', event: { hook_event_name: 'Stop', session_id: 'wt', cwd: '{here}', last_assistant_message: 'Done.' }, want: 0 },
  ],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const dir = scratchProject({ 'README.md': '# x\n' }, { guards: { instrument: {} } });
  const said = (reply: string): number => runHook(hookFile, dir, { hook_event_name: 'Stop', last_assistant_message: reply }).status ?? -1;
  const without = said('The plug-in is ready for you to test.');
  const quoted = said('The hook refuses "ready to test" with no report.');
  const plain = said('The tests are green.');
  put(join(dir, REPORT), toJson({ head: '', ok: false }));
  const red = said('You can now open the app.');
  put(join(dir, REPORT), toJson({ head: '', ok: true }));
  const green = said('Ready to test.');
  const rows: VerdictRow[] = [
    ['a handover with no report', without, 2],
    ['a quoted phrase hands nothing over', quoted, 0],
    ['a reply with no handover', plain, 0],
    ['a red report', red, 2],
    ['a green report of this commit', green, 0],
  ];
  return verdicts('handover-gate', rows);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'handover-gate', hook, selftest);
