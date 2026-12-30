// time-law (PreToolUse, Write|Edit|Bash): a timed part is built around the DAW's tempo from its first line (KWB-625). The sync rules
// were installed as text and nothing refused: a synth was built whole with synced delays that never followed the host, an arp deaf to
// the host's beat and modes that ignored the clock. A write that adds a timed parameter, or gives a DSP file its first time or rate,
// needs its row in design/time.json; a rhythm row's source takes its tempo from the one clock (core::CoreHost); a timbre row says
// why; a row's divisions only grow. `--selftest` proves it. A judge on the hook contract: it writes no file.
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readText } from './lib/files.mts';
import { gitOut, gitRun } from './lib/git-run.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { parseJson, toJson } from './lib/json.mts';
import { checkoutRoot, claudeRoot, insideProject } from './lib/project.mts';
import { runHook, scratchProject, verdicts } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import { deaf, judged, unlisted } from './lib/time-detect.mts';
import { MANIFEST, manifestFaults } from './lib/time-manifest.mts';
import type { TimeManifest } from './lib/time-manifest.mts';
import type { Env, Hook, VerdictRow } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { writesOf } from './lib/writes.mts';

const HOW = `Give it a row in ${MANIFEST} first: {"id", "kind": "rhythm"|"timbre", "files": [...]}; a rhythm row also "sync": ["host","internal","midi"], `
  + '"divisions", "default", "probe"; a timbre row "reason". Build it on the one clock: core::CoreHost (host first), never a tempo of its own.';

const tracked = (root: string, env: Env): string[] => (gitOut(['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, env }) ?? '').split('\n').filter(Boolean);
const manifestOf = (root: string): TimeManifest | null => {
  const text = readText(join(root, MANIFEST));
  return text === null ? null : parseJson<TimeManifest>(text);
};
const committed = (root: string, env: Env): TimeManifest | null => {
  const r = gitRun(['show', `HEAD:${MANIFEST}`], { cwd: root, env });
  return r.ok ? parseJson<TimeManifest>(r.stdout) : null;
};

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name === 'PostToolUse') return pass;
  const why: string[] = [];
  for (const w of writesOf(event, ctx.cwd, ctx.env)) {
    if (w.after === null || !insideProject(ctx.projectDir, w.path, ctx.cwd)) continue;
    const root = checkoutRoot(ctx.projectDir, w.path, ctx.cwd);
    const rel = relative(root, w.path).replace(/\\/g, '/');
    const own = claudeRoot(ctx.projectDir, w.path, ctx.cwd);
    const textOf = (file: string): string | null => (file === rel ? w.after : readText(join(root, file)));
    if (rel === MANIFEST) {
      const next = parseJson<TimeManifest>(w.after);
      why.push(...manifestFaults(next, committed(root, ctx.env)));
      why.push(...deaf(next, tracked(root, ctx.env), textOf).map((r) => `${r}: a rhythm block that never takes its tempo from the one clock`));
      continue;
    }
    if (!judged(rel)) continue;
    const manifest = manifestOf(own) ?? manifestOf(root);
    why.push(...unlisted(manifest, rel, w.before ?? '', w.after).map((u) => `${u} has no row in ${MANIFEST}`));
    const files = [...new Set([...tracked(root, ctx.env), rel])];
    why.push(...deaf(manifest, files, textOf, rel).map((r) => `${r}: a rhythm block that never takes its tempo from the one clock`));
  }
  if (!why.length) return pass;
  return refuse(`BLOCKED by time-law: sync is built in from the first line, the DAW's tempo first:\n${[...new Set(why)].map((w) => `  ${w}`).join('\n')}\n${HOW}`);
};

export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a note written in the worktree adds no timed part', event: { hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: '{wt}/notes.md', content: 'x\n' }, cwd: '{wt}' }, want: 0 },
    { label: 'a timed parameter with no manifest in the worktree', event: { hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: '{wt}/src/params/Layout.cpp', content: 'auto p = new juce::AudioParameterFloat ("delay.time", "Time", r, 1.0f);\n' }, cwd: '{wt}' }, want: 2 },
  ],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const manifest = (rows: unknown[]): string => toJson({ destinations: rows });
  const delay = { id: 'delay.time', kind: 'rhythm', sync: ['host', 'internal', 'midi'], divisions: ['1/4'], default: 'synced', probe: 'delay', files: ['src/dsp/delay/**'] };
  const dir = scratchProject({ 'README.md': '# x\n' });
  const bare = scratchProject({ 'design/time.json': manifest([delay]) });
  const write = (at: string, path: string, content: string): number => runHook(hookFile, at,
    { hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: join(at, path), content } }).status ?? -1;
  const param = 'auto p = new juce::AudioParameterFloat ("delay.time", "Time", r, 1.0f);\n';
  const rows: VerdictRow[] = [
    ['a timed parameter with no manifest', write(dir, 'src/params/Layout.cpp', param), 2],
    ['the same with its row', write(bare, 'src/params/Layout.cpp', param), 0],
    ['a DSP file gaining a time with no row', write(dir, 'src/dsp/echo/Echo.h', 'float delayMs = 0;\n'), 2],
    ['a sample rate is no time', write(dir, 'src/dsp/filter/F.h', 'double sampleRateHz = 0;\n'), 0],
    ['a rhythm block with a time of its own', write(bare, 'src/dsp/delay/Delay.h', 'float delayMs = 250;\n'), 2],
    ['a rhythm block on the one clock', write(bare, 'src/dsp/delay/Delay.h', 'float delayMs = (float) host.syncedMs (d, 250);\n'), 0],
    ['a timbre row with no reason', write(dir, 'design/time.json', manifest([{ id: 'c', kind: 'timbre', files: ['x'] }])), 2],
    ['a rhythm row in the wrong order', write(dir, 'design/time.json', manifest([{ ...delay, sync: ['internal', 'host', 'midi'] }])), 2],
    ['a good manifest', write(dir, 'design/time.json', manifest([delay])), 0],
    ['a test file is not the product', write(dir, 'tests/dsp/echo_test.cpp', 'float delayMs = 0;\n'), 0],
  ];
  return verdicts('time-law', rows);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'time-law', hook, selftest);
