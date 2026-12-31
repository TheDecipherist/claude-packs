// recordings-guard (PreToolUse; KWB-641): where the layout names a recordings folder, no capture, oracle run or emulator run is
// written into a scratch or build folder, and no brief or record points a gate at one inside a worktree: a clean-up takes those.
// Without "recordings" it judges nothing (the rule says to name one). A judge on the hook contract: it writes no file.
//   node recordings-guard.mjs --selftest
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { isDir } from './lib/files.mts';
import { gitOut } from './lib/git-run.mts';
import { fileURLToPath } from 'node:url';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { readLayout, scratchFolder } from './lib/layout.mts';
import { checkoutRoot, claudeRoot, insideProject } from './lib/project.mts';
import { recordingsOf } from './lib/recordings.mts';
import { git, runHook, scratchProject, snapshot, verdicts, writeOf, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Env, FileWrite, Hook, HookContext, HookEvent } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { writesOf } from './lib/writes.mts';

/** KWB-651: a recording is judged by the file itself, never a word of its folders (tracked oracle code is no recording): audio, a
 *  kept state, a run or a trace by its kind, and a raw dump only when its own name calls it a capture, run or state. */
const RECORDED = /\.(?:wav|aiff?|flac|pcm|raw|state|run|trace|events|lfot)$/i;
const NAMED_DUMP = /(?:^|[-_.])(?:captures?|recordings?|records?|runs?|states?)\d*(?:[-_.][^/]*)?\.(?:bin|dat)$/i;
/** A path into a worktree's scratch or build folder. */
const POINTS = /[^\s'"`]*\.claude\/worktrees\/[\w.-]+\/(?:out|build)\/[\w./-]+/g;
const RECORD_FILE = /(^|\/)records?\//i;

const buildTops = (root: string): string[] => {
  const out = readLayout(root)['buildOutput'];
  const globs = Array.isArray(out) ? out.filter((g): g is string => typeof g === 'string') : ['build/**'];
  return [...globs.map((g) => g.split('/')[0] ?? '').filter((n) => n !== '' && !n.includes('*')), scratchFolder(readLayout(root))];
};

const isRecording = (file: string): boolean => RECORDED.test(basename(file)) || NAMED_DUMP.test(basename(file));

/** Code and golden data under git can be made again: never a recording. */
const tracked = (file: string, env: Env): boolean => gitOut(['ls-files', '--error-unmatch', '--', basename(file)], { cwd: dirname(file), env }) !== null;

/** The files under a folder, or the file itself. */
const filesAt = (path: string): string[] =>
  isDir(path) ? readdirSync(path, { recursive: true, encoding: 'utf8' }).map((f) => join(path, f)) : [path];

/** Whether a write puts a recording there: what is copied or moved is read (a folder's files), else the file written. */
function records(w: FileWrite, env: Env): boolean {
  const from = w.from?.replace(/\/\*$/, '');
  if (from !== undefined && isDir(from)) return filesAt(from).some((f) => isRecording(f) && !tracked(f, env));
  return (isRecording(w.path) || isRecording(from ?? '')) && !tracked(from ?? w.path, env);
}

/** The written path, from its checkout, when it is a recording put where a clean-up reaches. */
function misplaced(event: HookEvent, ctx: HookContext): string | null {
  for (const w of writesOf(event, event.cwd ?? ctx.cwd, ctx.env)) {
    // a link takes nothing into the folder: a clean-up removes the link and leaves what it names
    if (w.op === 'delete' || w.op === 'link' || !insideProject(ctx.projectDir, w.path, ctx.cwd)) continue;
    const rel = relative(checkoutRoot(ctx.projectDir, w.path, ctx.cwd), w.path).replace(/^\.claude\/worktrees\/[^/]+\//, '');
    const tops = buildTops(claudeRoot(ctx.projectDir, w.path, ctx.cwd));
    if (tops.some((t) => rel.startsWith(`${t}/`)) && records(w, ctx.env)) return rel;
  }
  return null;
}

/** The path a brief or a record file newly points a reader at, inside a worktree's scratch or build, when it holds a recording. */
function pointed(event: HookEvent, cwd: string): string | null {
  const input = event.tool_input ?? {};
  const agent = event.tool_name === 'Agent' || event.tool_name === 'Task';
  if (!agent && !RECORD_FILE.test(String(input.file_path ?? ''))) return null;
  const text = String((agent ? input['prompt'] : input['content'] ?? input['new_string']) ?? '');
  const named = (text.match(POINTS) ?? []).map((p) => p.replace(/\.+$/, ''));
  return named.find((p) => filesAt(resolve(cwd, p)).some(isRecording)) ?? null;
}

export const hook: Hook = (event, ctx) => {
  const folder = recordingsOf(claudeRoot(ctx.projectDir, event.cwd ?? ctx.cwd, ctx.cwd), ctx.env['HOME']) ?? recordingsOf(ctx.projectDir, ctx.env['HOME']);
  if (folder === null) return pass;
  const found = misplaced(event, ctx) ?? pointed(event, event.cwd ?? ctx.cwd);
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
  const write = (root: string, file: string): number | null => runHook(hookFile, root, writeOf(`${root}/${file}`, 'x')).status;
  const brief = (prompt: string): number | null => runHook(hookFile, dir, { hook_event_name: 'PreToolUse', tool_name: 'Agent', tool_input: { prompt } }).status;
  const bash = (command: string): number | null =>
    runHook(hookFile, dir, { hook_event_name: 'PreToolUse', tool_name: 'Bash', cwd: dir, tool_input: { command } }).status;
  // KWB-651: code under git is never a recording, whatever its folder is called
  const put = (file: string): void => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), 'x\n'); };
  put('tests/oracle/__init__.py');
  put('tests/oracle/golden.wav');
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', 'tests/oracle');
  git(dir, 'commit', '-q', '-m', 'oracle');
  put('out/runs/kept/take.wav');
  put('out/runs/logs/notes.txt');
  const before = snapshot(dir);
  return verdicts('recordings-guard', [
    ['a capture into out/scratch is refused', write(dir, 'out/scratch/captures/run1.wav'), 2],
    ['a wav is refused whatever its folder is called', write(dir, 'out/scratch/plate/a.wav'), 2],
    ['a run dump into a worktree\'s build output is refused', write(dir, '.claude/worktrees/w/out/a/run1.bin'), 2],
    ['a state file is refused', write(dir, 'out/scratch/plate/voice.state'), 2],
    ['copying the tracked oracle code into scratch passes (KWB-651)', bash('cp -r tests/oracle out/scratch/plate/'), 0],
    ['copying one tracked module passes', bash('cp tests/oracle/__init__.py out/scratch/oracle/'), 0],
    ['a new .py module under an oracle folder passes', write(dir, 'out/scratch/oracle/probe.py'), 0],
    ['copying a tracked golden wav passes: git holds it', bash('cp tests/oracle/golden.wav out/scratch/g.wav'), 0],
    ['copying a folder that holds an untracked recording is refused', bash('cp -r out/runs/kept out/scratch/plate/'), 2],
    ['copying a folder of notes passes', bash('cp -r out/runs/logs out/scratch/plate/'), 0],
    ['a plain scratch file passes', write(dir, 'out/scratch/oracle/notes.txt'), 0],
    ['a source file about captures passes', write(dir, 'tools/capture.py'), 0],
    ['a brief that points into a worktree\'s scratch is refused', brief('judge against /p/.claude/worktrees/b2/out/scratch/o/run1.bin.'), 2],
    ['a brief that points at code in a worktree\'s scratch passes', brief('run /p/.claude/worktrees/b2/out/scratch/oracle/probe.py'), 0],
    ['a brief that points at the recordings folder passes', brief('judge against /tmp/captures-of-x/oracle/run1.bin'), 0],
    ['with no recordings folder named nothing is judged', write(bare, 'out/scratch/captures/run1.wav'), 0],
    ['a judge writes no file', writtenSince(dir, before).join(','), ''],
  ]);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'recordings-guard', hook, selftest);
