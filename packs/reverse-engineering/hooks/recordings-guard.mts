// recordings-guard (PreToolUse; KWB-641): where the layout names a recordings folder, no capture, oracle run or emulator run is
// written into a scratch or build folder, and no brief or record points a gate at one inside a worktree: a clean-up takes those.
// Without "recordings" it judges nothing (the rule says to name one). A judge on the hook contract: it writes no file.
//   node recordings-guard.mjs --selftest
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { readLayout, scratchFolder } from './lib/layout.mts';
import { checkoutRoot, claudeRoot, insideProject } from './lib/project.mts';
import { recordingsOf } from './lib/recordings.mts';
import { runHook, scratchProject, snapshot, verdicts, writeOf, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook, HookContext, HookEvent } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { writesOf } from './lib/writes.mts';

/** A recording by its name, in any part of the path. */
const RECORDING = /captur|oracle|recording|emu(?:lator)?[-_]?runs?/i;
/** A path into a worktree's scratch or build folder that names a recording. */
const POINTS = /\.claude\/worktrees\/[\w.-]+\/(?:out|build)[\w./-]*(?:captur|oracle|recording|emu(?:lator)?[-_]?runs?)[\w./-]*/i;
const RECORD_FILE = /(^|\/)records?\//i;

const buildTops = (root: string): string[] => {
  const out = readLayout(root)['buildOutput'];
  const globs = Array.isArray(out) ? out.filter((g): g is string => typeof g === 'string') : ['build/**'];
  return [...globs.map((g) => g.split('/')[0] ?? '').filter((n) => n !== '' && !n.includes('*')), scratchFolder(readLayout(root))];
};

/** The written path, from its checkout, when it is a recording put where a clean-up reaches. */
function misplaced(event: HookEvent, ctx: HookContext): string | null {
  for (const w of writesOf(event, event.cwd ?? ctx.cwd, ctx.env)) {
    if (w.op === 'delete' || !insideProject(ctx.projectDir, w.path, ctx.cwd)) continue;
    const rel = relative(checkoutRoot(ctx.projectDir, w.path, ctx.cwd), w.path).replace(/^\.claude\/worktrees\/[^/]+\//, '');
    const top = buildTops(claudeRoot(ctx.projectDir, w.path, ctx.cwd)).find((t) => rel.startsWith(`${t}/`));
    if (top !== undefined && RECORDING.test(rel.slice(top.length + 1))) return rel;
  }
  return null;
}

/** The path a brief or a record file newly points a reader at, inside a worktree's scratch or build. */
function pointed(event: HookEvent): string | null {
  const input = event.tool_input ?? {};
  if (event.tool_name === 'Agent' || event.tool_name === 'Task') return POINTS.exec(String(input['prompt'] ?? ''))?.[0] ?? null;
  if (!RECORD_FILE.test(String(input.file_path ?? ''))) return null;
  return POINTS.exec(String(input['content'] ?? input['new_string'] ?? ''))?.[0] ?? null;
}

export const hook: Hook = (event, ctx) => {
  const folder = recordingsOf(claudeRoot(ctx.projectDir, event.cwd ?? ctx.cwd, ctx.cwd), ctx.env['HOME']) ?? recordingsOf(ctx.projectDir, ctx.env['HOME']);
  if (folder === null) return pass;
  const found = misplaced(event, ctx) ?? pointed(event);
  if (found === null) return pass;
  return refuse(`BLOCKED by recordings-guard: ${found} is a recording in a scratch, build or worktree folder, where a clean-up takes it.\n` +
    `Recordings (captures, oracle runs, emulator runs a gate reads) live in ${folder} (layout.json "recordings"): write it there, and point the brief or record at it.\n`);
};

export const worktreeCase: WorktreeCase = {
  steps: [{ label: 'our own source in the worktree', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/src/dsp/Svf.cpp', content: '// x\n' } }, want: 0 }],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const layout = { folders: {}, concepts: {}, buildOutput: ['out/**'] };
  const dir = scratchProject({ 'a.txt': 'x\n' }, { ...layout, recordings: '/tmp/captures-of-x' } as typeof layout);
  const bare = scratchProject({ 'a.txt': 'x\n' }, layout);
  const before = snapshot(dir);
  const write = (root: string, file: string): number | null => runHook(hookFile, root, writeOf(`${root}/${file}`, 'x')).status;
  const brief = (prompt: string): number | null => runHook(hookFile, dir, { hook_event_name: 'PreToolUse', tool_name: 'Agent', tool_input: { prompt } }).status;
  return verdicts('recordings-guard', [
    ['a capture into out/scratch is refused', write(dir, 'out/scratch/captures/run1.wav'), 2],
    ['an oracle run into a worktree\'s build output is refused', write(dir, '.claude/worktrees/w/out/oracle_runs/a.bin'), 2],
    ['a plain scratch file passes', write(dir, 'out/scratch/notes.txt'), 0],
    ['a source file about captures passes', write(dir, 'tools/capture.py'), 0],
    ['a brief that points into a worktree\'s scratch is refused', brief('judge against /p/.claude/worktrees/b2/out/scratch/oracle/r1.bin'), 2],
    ['a brief that points at the recordings folder passes', brief('judge against /tmp/captures-of-x/oracle/r1.bin'), 0],
    ['with no recordings folder named nothing is judged', write(bare, 'out/scratch/captures/run1.wav'), 0],
    ['a judge writes no file', writtenSince(dir, before).join(','), ''],
  ]);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'recordings-guard', hook, selftest);
