// stay-inside: a write outside the project is refused, with what to do instead (2026-11-25; it used to stop the session, which
// taught nothing and left the user to restart the work). The kit's laws judge only what is inside the project, so a write
// anywhere else is work that left them: supernova2's overnight run wrote 260 times under /tmp (scripts, lists, results), judged by
// nothing (KWB-next, 2026-11-14). The user: "a write outside the project means that claude decided it didnt want to follow our rules
// and somehow escaped". A write into another project (a folder inside another git repository: the kit, the reference library, the
// machine catalog) is updating that project and passes; inside-the-project judges another checkout of this same repository. Anything
// else, /tmp included, is refused (exit 2): the call never runs, and the reason names what to do instead (`insteadOf`).
// Writes are a write tool's path, and every file a shell command writes (lib/shell-writes.mts: redirects, heredocs, cp, mv, tee, rm,
// touch, sed -i ...). /dev/* is no file. One more place passes, only with the owner's yes written in the layout: the build's own
// plugin copy for a host gate (auval finds only an installed component), `guards.stayInside.pluginCopies` naming each bundle, and a
// write passes only into `~/Library/Audio/Plug-Ins/Components` or `VST3`, at or inside a bundle so named (KWB-next, WB-10). And a note
// in Claude Code's own memory folder for this project passes (`isOwnMemoryNote`).
//   node stay-inside.mjs --selftest
import { existsSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contextOf, isMain, runAsHook } from './lib/hook-log.mts';
import { toJson } from './lib/json.mts';
import { readLayout } from './lib/layout.mts';
import { checkoutRoot, insideProject } from './lib/project.mts';
import { isStartProjectRun } from './lib/start-project-run.mts';
import { git, runHook, scratchProject, verdicts } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import { advisedScratch, gitIgnores } from './lib/scratch-advice.mts';
import { shellWrites } from './lib/shell-writes.mts';
import { lastPrompt } from './lib/turn.mts';
import type { Hook, HookEvent, Layout, VerdictRow } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';

const WRITERS: ReadonlySet<string> = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);
const real = (p: string): string => { try { return realpathSync(p); } catch { return resolve(p); } };

/** The root of the git repository a path lies in (its nearest folder holding .git), or null when it lies in none. */
export function repoOf(path: string): string | null {
  for (let dir = dirname(resolve(path)); ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.git'))) return dir;
    if (dirname(dir) === dir) return null;
  }
}

/** The plug-in folders a host gate reads, under the user's home. */
const PLUGIN_FOLDERS = ['Library/Audio/Plug-Ins/Components', 'Library/Audio/Plug-Ins/VST3'] as const;

/** True when `path` is, or lies inside, a bundle the owner allowed (`bundles`) in one of the host gates' plug-in folders. */
export function isAllowedPluginCopy(path: string, bundles: readonly string[], home: string | undefined): boolean {
  if (!home || !bundles.length) return false;
  return PLUGIN_FOLDERS.some((folder) => bundles.some((name) => {
    const bundle = join(home, folder, name);
    return name.length > 0 && !name.includes('/') && (path === bundle || path.startsWith(`${bundle}/`));
  }));
}

/** True when `path` is a note in Claude Code's own memory folder for this project (`<config>/projects/<project path, each character
 *  that is no letter or digit a dash>/memory/<name>.md`, config being CLAUDE_CONFIG_DIR or ~/.claude): the harness keeps what the user
 *  asks it to remember there, outside every project, and a refusal stopped the session on the user's own "make a note in memory"
 *  (KWB-next, 2026-11-21). Only a Markdown file directly in that folder: another project's memory, a subfolder, a script, and the rest
 *  of ~/.claude still stop the session. */
export function isOwnMemoryNote(path: string, root: string, env: Record<string, string | undefined>): boolean {
  const config = env.CLAUDE_CONFIG_DIR ?? (env.HOME ? join(env.HOME, '.claude') : undefined);
  if (!config) return false;
  const folder = join(config, 'projects', resolve(root).replace(/[^A-Za-z0-9]/g, '-'), 'memory');
  return dirname(path) === folder && path.endsWith('.md');
}

/** The paths the user's own prompt this turn names (`~/...` or an absolute path), each resolved. */
export function namedPaths(prompt: string, home: string | undefined): string[] {
  const found = prompt.match(/(?<![\w./~-])(?:~\/|\/(?:Users|Volumes|opt|usr\/local|etc)\/)[^\s`'"()<>,;]*/g) ?? [];
  return found.map((p) => p.replace(/[.:!?]+$/, '').replace(/\/+$/, ''))
    .map((p) => (p.startsWith('~/') ? (home ? join(home, p.slice(2)) : '') : p)).filter((p) => p.length > 1);
}

/** True when the user's own prompt this turn names `path` or a folder above it (the user, 2026-11-25: "that hook allows you to write
 *  outside the project when I specifically tell you to"; "update the ~/.claude/CLAUDE.md" had been refused). Naming the home folder or
 *  ~/projects opens nothing: the named folder must be more than that. Only the user's own words count: lib/last-prompt reads the
 *  prompt that started the turn, never a tool result, pasted text an agent quotes, or the model's own words. */
export function namedByUser(path: string, prompt: string, home: string | undefined): boolean {
  const wide = new Set([home, home ? join(home, 'projects') : undefined, '/', '/Users'].filter((p): p is string => !!p));
  return namedPaths(prompt, home).some((n) => !wide.has(n) && (path === n || path.startsWith(`${n}/`)));
}

/** The bundles the owner allows copied for a host gate: layout.json `guards.stayInside.pluginCopies`. */
function pluginCopies(root: string): string[] {
  const list = readLayout(root).guards?.stayInside?.pluginCopies;
  return Array.isArray(list) ? list.filter((n): n is string => typeof n === 'string') : [];
}

/** The files a call writes: a write tool's path, or every file its shell command writes. */
export function writtenBy(event: HookEvent, cwd: string, env: Record<string, string | undefined>): string[] {
  const input = event.tool_input ?? {};
  if (WRITERS.has(event.tool_name ?? '')) return [input.file_path, input.notebook_path].filter((p): p is string => typeof p === 'string');
  if (event.tool_name === 'Bash' && typeof input.command === 'string') return shellWrites(input.command, cwd, env).map((w) => w.path);
  return [];
}

/** The written paths that are neither inside the project nor inside another project. */
export function escapes(paths: readonly string[], root: string, cwd: string): string[] {
  const home = real(root);
  return paths.map((p) => resolve(cwd, p)).filter((p) => {
    if (p.startsWith('/dev/')) return false;
    if (insideProject(root, p, cwd) || insideProject(home, real(dirname(p)), cwd)) return false;
    const repo = repoOf(p);
    return repo === null || real(repo) === home;   // no project at all; this project itself through another path is judged as inside
  });
}

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name !== 'PreToolUse') return pass;
  const cwd = event.cwd ?? ctx.cwd;
  const bundles = pluginCopies(ctx.projectDir);
  const prompt = event.transcript_path ? lastPrompt(event.transcript_path) : '';
  const out = escapes(writtenBy(event, cwd, ctx.env), ctx.projectDir, cwd)
    .filter((p) => !isAllowedPluginCopy(p, bundles, ctx.env.HOME) && !isOwnMemoryNote(p, ctx.projectDir, ctx.env))
    .filter((p) => !namedByUser(p, prompt, ctx.env.HOME));
  if (!out.length) return pass;
  // KWB-456: the start-project tool's own run, and nothing else in the call, may begin a project that does not exist yet
  const command = event.tool_name === 'Bash' && typeof event.tool_input?.command === 'string' ? event.tool_input.command : '';
  if (command && isStartProjectRun(command, cwd, [ctx.projectDir, checkoutRoot(ctx.projectDir, join(cwd, 'x'), cwd)], ctx.env.HOME)) return pass;
  return refuse(
    `REFUSED by stay-inside: this call writes outside the project, to ${out.slice(0, 3).join(', ')}${out.length > 3 ? ` and ${out.length - 3} more` : ''}, `
    + 'which is no other project. Every law of the kit judges only what is inside the project, so the call did not run. '
    + 'To start a new project, run node .claude/tools/start-project.mjs <name> --sources <dir>. '
    + `${insteadOf(out, ctx.env, advisedScratch(ctx.projectDir, ctx.layout))} Do not write it by another route (another command, a script, a link): that is the same escape.`,
  );
};

const TEMP = /^\/(?:private\/)?(?:tmp|var\/folders)\//;

/** What to do instead, by where the write was going. The refusal teaches and the session goes on: halting it taught nothing and
 *  left the user to restart the work (the user, 2026-11-25: "You need to receive a message that tells you what you are doing
 *  wrong", after a plug-in install stopped the collider session). */
export function insteadOf(paths: readonly string[], env: Record<string, string | undefined>, scratch = 'out/scratch'): string {
  if (env.HOME && paths.some((p) => PLUGIN_FOLDERS.some((f) => p.startsWith(`${join(env.HOME ?? '', f)}/`)))) {
    return 'Installing a plug-in is the owner\'s: give the user the copy command to run as `! <command>`, or, with their yes, name each '
      + 'bundle in .claude/layout.json `guards.stayInside.pluginCopies` and copy again.';
  }
  const tmp = env.TMPDIR ? resolve(env.TMPDIR) : null;
  if (paths.some((p) => TEMP.test(p) || (tmp !== null && p.startsWith(`${tmp}/`)))) {
    // the layout's one scratch folder, which protect-vendor lets be written (KWB-329)
    return `Scratch files go inside the project, in a scratch folder this repository's git ignores: use ${scratch}/ and run the same command there.`;
  }
  return 'A file outside every project is the user\'s to write: give them the command to run as `! <command>`, and go on with the rest of the work.';
}

/** A write in the worktree, and one in the main checkout, pass: both are inside the project. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a write in the worktree', event: { hook_event_name: 'PreToolUse', cwd: '{wt}', tool_name: 'Write', tool_input: { file_path: '{wt}/src/a.cpp', content: 'x' } }, want: 0 },
    { label: 'a write in the main checkout', event: { hook_event_name: 'PreToolUse', cwd: '{here}', tool_name: 'Write', tool_input: { file_path: '{here}/src/a.cpp', content: 'x' } }, want: 0 },
  ],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const dir = scratchProject({ 'src/a.cpp': 'a\n' });
  const other = scratchProject({ 'README.md': '# other\n' });
  git(other, 'init', '-q');
  const loose = scratchProject({});   // a folder in no repository, like /tmp
  const home = scratchProject({});    // a user's home, holding no repository
  const allowed = { guards: { stayInside: { pluginCopies: ['Unit.component', 'Unit.vst3'] } } };
  const yes = scratchProject({ '.claude/layout.json': JSON.stringify({ folders: {}, concepts: {}, ...allowed }) });
  const ownScratch = scratchProject({ '.claude/layout.json': toJson({ folders: {}, concepts: {}, scratch: 'build/scratch' }) });
  const repoIgnoring = (ignore: string): string => {
    const r = scratchProject({ '.gitignore': ignore, 'src/a.cpp': 'a\n' });
    git(r, 'init', '-q');
    return r;
  };
  const ignoresOut = repoIgnoring('out/\n');
  const ignoresBuild = repoIgnoring('build/\n');
  const stopsIn = (root: string, ev: Record<string, unknown>): boolean => {
    const v = hook({ hook_event_name: 'PreToolUse', cwd: root, ...ev }, contextOf({ projectDir: root, cwd: root, env: { CLAUDE_PROJECT_DIR: root, HOME: home } }));
    return !(v instanceof Promise) && v.code === 2 && !v.stdout.includes('"continue":false');
  };
  const adviceIn = (root: string, ev: Record<string, unknown>): string => {
    const v = hook({ hook_event_name: 'PreToolUse', cwd: root, ...ev }, contextOf({ projectDir: root, cwd: root, env: { CLAUDE_PROJECT_DIR: root, HOME: home } }));
    return v instanceof Promise ? '' : v.stderr;
  };
  const plugIns = join(home, 'Library/Audio/Plug-Ins');
  const memoryOf = (h: string, root: string): string => join(h, '.claude/projects', root.replace(/[^A-Za-z0-9]/g, '-'), 'memory');
  const stops = (ev: Record<string, unknown>): boolean => {
    const v = hook({ hook_event_name: 'PreToolUse', cwd: dir, ...ev }, contextOf({ projectDir: dir, cwd: dir, env: { CLAUDE_PROJECT_DIR: dir } }));
    return !(v instanceof Promise) && v.code === 2 && !v.stdout.includes('"continue":false');
  };
  const write = (file_path: string): Record<string, unknown> => ({ tool_name: 'Write', tool_input: { file_path, content: 'x\n' } });
  // a transcript whose last prompt is the user's `text`; and one where the path appears only in a tool's result
  let n = 0;
  const transcript = (lines: readonly unknown[]): string => {
    const f = join(dir, `t-${n++}.jsonl`);
    writeFileSync(f, `${lines.map((l) => toJson(l)).join('\n')}\n`);
    return f;
  };
  const said = (text: string): string => transcript([{ type: 'user', message: { role: 'user', content: text } }]);
  const saidInResult = (text: string): string => transcript([{ type: 'user', message: { role: 'user', content: 'go on' } },
    { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'x', content: text }] } }]);
  const bash = (command: string): Record<string, unknown> => ({ tool_name: 'Bash', tool_input: { command } });
  const runner = runHook(hookFile, dir, { hook_event_name: 'PreToolUse', cwd: dir, ...write('/tmp/stay-inside-probe.py') });
  const tool = join(dir, '.claude/tools/start-project.mjs');
  const rows: VerdictRow[] = [
    ['a write inside the project', stops(write(join(dir, 'src/b.cpp'))), false],
    ['a write to /tmp stops the session', stops(write('/tmp/stay-inside-probe.py')), true],
    ['a write to a folder in no repository stops it', stops(write(join(loose, 'x.py'))), true],
    ['a write into another project (another git repository) passes', stops(write(join(other, 'notes.md'))), false],
    ['a heredoc into /tmp stops it', stops(bash("cat > /tmp/scan.py <<'E'\nprint(1)\nE")), true],
    ['a redirect into /tmp stops it', stops(bash('python3 tools/x.py > /tmp/out.csv')), true],
    ['a copy to /tmp stops it', stops(bash('cp src/a.cpp /tmp/a.cpp')), true],
    ['a redirect inside the project passes', stops(bash('python3 tools/x.py > build/out.csv')), false],
    ['output to /dev/null passes', stops(bash('make 2>/dev/null')), false],
    ['a read of /tmp passes', stops(bash('cat /tmp/anything')), false],
    ['the owner\'s bundle copied into Components passes', stopsIn(yes, bash(`cp -R build/Unit.component ${plugIns}/Components/Unit.component`)), false],
    ['a file inside the owner\'s VST3 bundle passes', stopsIn(yes, write(`${plugIns}/VST3/Unit.vst3/Contents/Info.plist`)), false],
    ['the gate removing its copy passes', stopsIn(yes, bash(`rm -rf ${plugIns}/Components/Unit.component`)), false],
    ['a bundle the owner did not name stops it', stopsIn(yes, write(`${plugIns}/Components/Other.component/x`)), true],
    ['the owner\'s bundle in another plug-in folder stops it', stopsIn(yes, write(`${plugIns}/HAL/Unit.component/x`)), true],
    ['the plug-in folder itself stops it', stopsIn(yes, write(`${plugIns}/Components/loose.txt`)), true],
    ['with no yes in the layout the copy stops it', stopsIn(dir, write(`${plugIns}/Components/Unit.component/x`)), true],
    ['a note in this project\'s own Claude Code memory folder passes', stopsIn(dir, write(join(memoryOf(home, dir), 'a-note.md'))), false],
    ['the memory index passes', stopsIn(dir, write(join(memoryOf(home, dir), 'MEMORY.md'))), false],
    ['another project\'s memory folder stops it', stopsIn(dir, write(join(memoryOf(home, other), 'a-note.md'))), true],
    ['a file there that is no note stops it', stopsIn(dir, write(join(memoryOf(home, dir), 'run.sh'))), true],
    ['a folder inside the memory folder stops it', stopsIn(dir, write(join(memoryOf(home, dir), 'deep/a-note.md'))), true],
    ['the rest of ~/.claude stops it', stopsIn(dir, write(join(home, '.claude/settings.json'))), true],
    ['the runner gets a refusal on exit 2, and the session goes on', runner.status === 2 && runner.stderr.includes('REFUSED by stay-inside')
      && !runner.stdout.includes('"continue":false'), true],
    ['a scratch write is told to use out/scratch/', adviceIn(dir, write('/tmp/stay-inside-probe.py')).includes('out/scratch/'), true],
    ['KWB-381: a repo that ignores out/ is told out/scratch/', adviceIn(ignoresOut, write('/tmp/stay-inside-probe.py')).includes('use out/scratch/'), true],
    ['KWB-381: a repo that ignores only build/ is told build/scratch/, a folder it ignores', adviceIn(ignoresBuild, write('/tmp/stay-inside-probe.py')).includes('use build/scratch/'), true],
    ['KWB-381: every advised folder is ignored by git', [ignoresOut, ignoresBuild].every((r) => gitIgnores(r, advisedScratch(r, {} as Layout))), true],
    ["KWB-329: and a project's own scratch folder where its layout names one", adviceIn(ownScratch, write('/tmp/stay-inside-probe.py')).includes('build/scratch/'), true],
    ["KWB-331: a loop's links inside the project pass", stopsIn(dir, bash(`cd ${dir}/wt14/build && S=${dir}/wt9/build; for d in a b; do [ -e $d ] || ln -s $S/$d $d; done`)), false],
    ["KWB-331: a loop's write outside the project still stops it", stopsIn(dir, bash('for d in a b; do echo x > /opt/stay-inside-probe/$d; done')), true],
    ['a plug-in copy is told the owner\'s two ways', /pluginCopies[\s\S]*! <command>|! <command>[\s\S]*pluginCopies/
      .test(adviceIn(dir, write(`${plugIns}/VST3/Unit.vst3/x`))), true],
    ['any other write is told to hand the user the command', adviceIn(dir, write('/opt/stay-inside-probe/x.py')).includes('! <command>'), true],
    ['every refusal says another route is the same escape', adviceIn(dir, write(join(loose, 'x.py'))).includes('another route'), true],
    ['KWB-456: the start-project tool\'s run passes where its target is no project yet', stops(bash(`node ${tool} jupiter80 --sources ${join(loose, 'dl')}`)), false],
    ['KWB-456: the same run with `&& rm ...` chained is refused', stops(bash(`node ${tool} jupiter80 && rm -rf ${join(loose, 'x')}`)), true],
    ['KWB-456: the same run with a redirect into a non-project is refused', stops(bash(`node ${tool} jupiter80 > ${join(loose, 'x.txt')}`)), true],
    ['KWB-456: a plain mv into a non-project is still refused', stops(bash(`mv ${join(loose, 'dl')} ${join(loose, 'jupiter80')}/sources`)), true],
    ['KWB-456: the refusal names the tool', adviceIn(dir, write(join(loose, 'x.py'))).includes('start-project.mjs <name> --sources <dir>'), true],
    ['a file the user named in this turn\'s prompt passes', stopsIn(dir, { ...write(join(home, '.claude/CLAUDE.md')), transcript_path: said('update the ~/.claude/CLAUDE.md please') }), false],
    ['a file inside a folder the user named passes', stopsIn(dir, { ...write(join(home, '.claude/skills/x/SKILL.md')), transcript_path: said('fix the skills in ~/.claude/skills/') }), false],
    ['a file the prompt did not name still stops it (planted)', stopsIn(dir, { ...write(join(home, '.claude/settings.json')), transcript_path: said('update the ~/.claude/CLAUDE.md') }), true],
    ['naming only the home folder or ~/projects opens nothing', stopsIn(dir, { ...write(join(home, 'projects/loose/x.py')), transcript_path: said('look in ~/projects and ~/') }), true],
    ['a path named only in a tool result, not by the user, opens nothing', stopsIn(dir, { ...write(join(home, '.claude/CLAUDE.md')), transcript_path: saidInResult('~/.claude/CLAUDE.md') }), true],
  ];
  return verdicts('stay-inside', rows);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'stay-inside', hook, selftest);
