// PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): code this project did not write is read-only, to every
// route that writes (WB-69): a tool, or a shell command that writes, copies, moves or deletes there.
//  - Vendored and generated code (JUCE, third_party, _deps, build output) and the project's own read-only paths
//    (.claude/layout.json "protected"). Agents "fixing" a bug inside JUCE is a reported
//    failure mode; fix our code or wrap the library instead.
//  - COPY TREES: every layout folder whose "kind" is "copy" (another project's code, copied unchanged and proved, from
//    the copy-and-prove skill). Let through: git, and the project's sanctioned copy tools, run as `python3 <tool>`:
//    .claude/layout.json "guards": { "copy": { "tools": ["tools/copy_x.py", ...] } }. A new copy tree is guarded the
//    moment its folder is declared with "kind": "copy".
// One law, read-only paths: the separate copy-tree guard (copy-tree-guard.py) is merged in here.
// A path in an agent worktree (.claude/worktrees/<name>/...) is judged as the same path in the project.
// A nested clone under build/_deps is vendored code too (Sub37 WB-2: checkoutRoot counts only this repo's worktrees).
// `--selftest` plants a write into each kind of read-only path and lets the allowed ones through.
// On the hook contract (typescript order W4): a judge; its rows plant writes into each kind of read-only path with no process
// folder change (the law takes the project and the environment it judges in).
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { matchesAny } from './lib/glob.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { foldersOfKind, readLayout, scratchFolder } from './lib/layout.mts';
import { advisedScratch } from './lib/scratch-advice.mts';
import { claudeRoot, insideProject, relInCheckout } from './lib/project.mts';
import { editOf, git, put, runHook, scratchProject, snapshot, verdicts, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Env, Hook, HookEvent, Layout, VerdictRow, WriteOp } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { shellWrites } from './lib/shell-writes.mts';
import { writesOf } from './lib/writes.mts';

const DEFAULT_GLOBS: readonly string[] = ['JUCE/**', '**/JUCE/modules/**', 'JuceLibraryCode/**', 'libs/**', 'third_party/**', 'external/**', '_deps/**'];

const stringsOf = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);
// The build output; a project whose build lives elsewhere names it in layout.json "buildOutput" (a build in out/, while build/
// holds the report and the pictures, which agents write). Any nested clone under build/_deps stays vendored either way.
const buildGlobs = (layout: Layout): string[] => [...(layout.buildOutput === undefined ? ['build/**'] : stringsOf(layout.buildOutput)), 'build/_deps/**'];
/** The project's sanctioned copy tools: layout.json guards.copy.tools. */
function copyTools(layout: Layout): string[] {
  const copy = layout.guards?.['copy'];
  return copy !== null && typeof copy === 'object' ? stringsOf((copy as { tools?: unknown }).tools) : [];
}

/** A write that is wrong: the path, the copy tree it is in (if any), the layout that said so, and whether it breaks a writeOnce path. */
export interface Hit { rel: string; layout: Layout; tree?: string; once?: boolean; why?: string }

// What makes a write to this file wrong, or null. `root` is the project's folder.
// layout.json "writeOnce" globs (KWB-21): evidence a command leaves; a new file may be added, an existing one is never changed,
// moved or deleted, so what a gate recorded stays what it recorded.
function judge(root: string, file: string, base: string, env: Env, op: WriteOp = 'write'): Hit | null {
  const abs = resolve(base, file);
  if (!insideProject(root, abs, base)) return null;
  const rel = relInCheckout(root, abs, base).replace(/^\.claude\/worktrees\/[^/]+\//, '');
  const layout = readLayout(claudeRoot(root, abs, base));
  const tree = foldersOfKind(layout, 'copy').find((t) => rel === t || rel.startsWith(`${t}/`));
  if (tree) return { rel, tree, layout };
  // KWB-115: clearing a build folder the layout itself declares as build output is the project's to do; writing into it is not.
  if (op === 'delete' && layout['buildOutput'] !== undefined && matchesAny(rel, stringsOf(layout['buildOutput'])) && !matchesAny(rel, stringsOf(layout.protected))) return null;
  if (matchesAny(rel, [...DEFAULT_GLOBS, ...stringsOf(layout.protected)])) return { rel, layout };
  if (matchesAny(rel, buildGlobs(layout)) && !writable(rel, layout, root, env)) return { rel, layout };
  if (matchesAny(rel, stringsOf(layout.writeOnce)) && (op === 'delete' || existsSync(abs)) && !withdrawn(rel, layout, op)) return { rel, layout, once: true };
  return null;
}

// Under the build output, the project's scratch folder (the one stay-inside names, KWB-329) and the work folders its own tools
// write into (KWB-328) are writable; the rest of it is the build's.
const writable = (rel: string, layout: Layout, root: string, env: Env): boolean =>
  rel.startsWith(`${advisedScratch(root, layout, env)}/`) || matchesAny(rel, stringsOf(layout.workFolders));

// A writeOnce file the layout withdraws, with the user's reason, may be removed, and only removed (KWB-330)
const withdrawn = (rel: string, layout: Layout, op: WriteOp): boolean =>
  op === 'delete' && typeof layout.withdrawals?.[rel] === 'string' && (layout.withdrawals[rel] ?? '').trim() !== '';

// Every file the call writes, by any route (lib/writes.mts): Write, Edit, MultiEdit, NotebookEdit, and the
// shell's >, >>, tee, sed -i, perl -i, cp, mv (its source too), ln, rm, truncate, touch, dd of=, a heredoc.
export function hitOf(event: HookEvent, root: string, env: Env): Hit | null {
  for (const w of writesOf(event, event.cwd ?? root, env)) {
    const hit = judge(root, w.path, root, env, w.op);
    if (hit) return { ...hit, why: event.tool_name === 'Bash' ? `the command writes ${hit.rel}` : hit.rel };
  }
  // KWB-431: evidence is written once to a script's own open(p, 'w') as to a redirect, so a script file the command runs (python3 tools/x.py
  // <evidence file>, sh run.sh) is read for what it writes. Only the write-once law reads scripts: every other law keeps a script file as
  // the project's own reviewed tool.
  if (event.tool_name === 'Bash') {
    for (const w of shellWrites(event.tool_input?.command ?? '', event.cwd ?? root, env, true)) {
      const hit = judge(root, w.path, root, env, w.op);
      if (hit?.once) return { ...hit, why: `the command, or a script it runs, writes ${hit.rel}` };
    }
  }
  return null;
}

function message({ why, tree, layout, once }: Hit): string {
  if (once) {
    return `BLOCKED by protect-vendor: ${why}, which already exists under a "writeOnce" path of .claude/layout.json: evidence is\n` +
      'written once and never changed, moved or deleted. Write the new run to a new file name beside it.\n';
  }
  if (!tree) {
    return `BLOCKED by protect-vendor: ${why} is vendored/generated code and is read-only.\n` +
      'Fix our own code, wrap the library, or ask the user if the library itself must change.\n' +
      'If this folder is not build output, name where the build really goes in .claude/layout.json "buildOutput" (default build/**), and "writeOnce" for evidence kept there.\n' +
      `Scratch files go in ${scratchFolder(layout)}/ (or the git-ignored one stay-inside advises); a folder your own tools write into under the build output is named in "workFolders".\n`;
  }
  const tools = copyTools(layout);
  return `BLOCKED by protect-vendor: ${why}, in the copy tree ${tree}. A copy tree (a folder of kind "copy" in .claude/layout.json) is read-only:\n` +
    `its files come only from the project's copy tools${tools.length ? ` (${tools.map((t) => `python3 ${t}`).join(', ')})` : ''}, each with its origin line and licence row.\n` +
    'Fix the code that uses the copy. If the copy itself must change, that is the user\'s to say, then a pinned change under null tests (.claude/rules/copy-trees-read-only.md).\n';
}

export const hook: Hook = (event, ctx) => {
  const hit = hitOf(event, ctx.projectDir, ctx.env);
  return hit ? refuse(message(hit)) : pass;
};

/** The copy tree, the vendored folder and the sanctioned tool are judged by the worktree's own layout, tool or shell alike. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'our own source in the worktree', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/src/dsp/Svf.cpp', content: '// x\n' } }, want: 0 },
    { label: 'vendored code in the worktree', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/third_party/lib/lib.h', content: '// x\n' } }, want: 2 },
    { label: 'a copy tree file by a tool', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/src/engines/copied/Voice.h', content: '// x\n' } }, want: 2 },
    { label: 'a copy tree file by the shell', event: { tool_name: 'Bash', tool_input: { command: "sed -i '' s/a/b/ {wt}/src/engines/copied/Voice.h" } }, want: 2 },
    { label: 'the copy tree by its sanctioned tool', event: { tool_name: 'Bash', tool_input: { command: 'python3 tools/copy_in.py {wt}/src/engines/copied/Voice.h' } }, want: 0 },
    { label: 'the shell on our own file', event: { tool_name: 'Bash', tool_input: { command: "sed -i '' s/a/b/ {wt}/src/engines/Own.h" } }, want: 0 },
  ],
};

// Plants a write into each kind of read-only path, and the ones that must pass, through the law itself.
function routeRows(): VerdictRow[] {
  const root = scratchProject({}, {
    folders: { a: { path: 'lib/engines/src/tabula', kind: 'copy' }, b: { path: 'lib/app/tabula', kind: 'copy' }, c: { path: 'lib/effects/src/tabula', kind: 'copy' }, d: { path: 'lib/app' } },
    protected: ['design/reference/**'],
    guards: { copy: { tools: ['tools/copy_tabula.py', 'tools/copy_reimport.py', 'tools/copy_promote.py'] } },
  });
  const W = (f: string): HookEvent => ({ tool_name: 'Write', tool_input: { file_path: join(root, f) } });
  const E = (f: string): HookEvent => ({ tool_name: 'Edit', tool_input: { file_path: join(root, f), old_string: 'a', new_string: 'b' } });
  const N = (f: string): HookEvent => ({ tool_name: 'NotebookEdit', tool_input: { notebook_path: join(root, f) } });
  const B = (c: string): HookEvent => ({ tool_name: 'Bash', tool_input: { command: c } });
  const refused = [
    W('lib/app/tabula/tabula/src/engine/PianoBridge.cpp'), E('lib/engines/src/tabula/tabula/src/engine/Voice.h'), W('lib/effects/src/tabula/x/New.h'),
    W('.claude/worktrees/agent-x/lib/app/tabula/tabula/tools/p.cpp'), N('lib/app/tabula/n.ipynb'), W('JUCE/modules/juce_core/x.h'), E('design/reference/look.md'),
    B("sed -i 's/0.5f/0.6f/' lib/app/tabula/tabula/src/engine/PianoBridge.cpp"), B('echo x > lib/engines/src/tabula/tabula/src/util/Dev.h'),
    B('cp /tmp/x.h lib/app/tabula/tabula/src/engine/'), B("cd lib && perl -pi -e 's/a/b/' engines/src/tabula/dspblocks/include/dsp/Drive.h"), B('mv lib/app/tabula/a.h lib/app/src/a.h'), B("cat > build/x.h <<'EOF'\nx\nEOF"),
    B('rm lib/app/tabula/tabula/tools/piano_prebuild.cpp'), B('cat a | tee -a lib/effects/src/tabula/x.h'),
    B('python3 tools/my_copy_tabula.py; rm lib/app/tabula/tabula/tools/piano_prebuild.cpp'), B('python3 out/copy_promote.py && cp x lib/app/tabula/y.h'),
    B('dd if=/dev/zero of=lib/app/tabula/z.bin bs=1 count=1'),
  ];
  const passed = [
    W('lib/app/src/pianos.h'), E('lib/engines/src/engines.cpp'), W('lib/app/tabulax/y.h'), W('/elsewhere/lib/app/tabula/x.h'),
    B('python3 tools/copy_tabula.py'), B('python3 tools/copy_reimport.py --no-proofs'), B('python3 tools/copy_promote.py lib/engines/src/tabula/tabula/src/engine/FireSaw.h --proof true'),
    B('grep -rn loadFrom lib/app/tabula > out/grep.txt'), B('cp lib/app/tabula/tabula/src/engine/PianoBridge.h /tmp/x.h'),
    B('git rm -q lib/app/tabula/tabula/tools/old.cpp'), B('cat lib/engines/src/tabula/tabula/src/engine/Voice.h 2>&1 | head'),
    B('cmake --build build -j8 > out/log.txt'), B('cd /elsewhere/other && rm lib/app/tabula/x.h'), B("echo 'rm lib/app/tabula/x.h'"),
  ];
  const label = (event: HookEvent): string => JSON.stringify(event.tool_input).slice(0, 90);
  return [
    ...refused.map((event): VerdictRow => [`refused: ${label(event)}`, hitOf(event, root, {}) ? 1 : 0, 1]),
    ...passed.map((event): VerdictRow => [`let through: ${label(event)}`, hitOf(event, root, {}) ? 1 : 0, 0]),
  ];
}

// A git project with FetchContent's JUCE clone under build/_deps and an agent worktree.
function repoRows(hookFile: string): VerdictRow[] {
  const dir = scratchProject({ 'src/dsp/Svf.cpp': '// svf\n', 'design/ref.md': 'x\n' }, { folders: {}, concepts: {}, protected: ['design/**'] });
  git(dir, 'init', '-q');
  git(dir, 'add', 'src', '.claude');
  git(dir, 'commit', '-qm', 'init');
  git(dir, 'worktree', 'add', '-q', '.claude/worktrees/agent-x', '-b', 'work/x');
  put(join(dir, 'build/_deps/juce-src/modules/juce_core/juce_core.h'), '// juce\n');
  git(join(dir, 'build/_deps/juce-src'), 'init', '-q');
  const wt = join(dir, '.claude/worktrees/agent-x');
  const before = snapshot(dir);
  const e = (file: string): number | null => runHook(hookFile, dir, editOf(join(dir, file))).status;
  const rows: VerdictRow[] = [
    ['our own source', e('src/dsp/Svf.cpp'), 0],
    ['JUCE modules', e('JUCE/modules/juce_core/juce_core.h'), 2],
    ['a nested clone under build/_deps (Sub37 WB-2)', e('build/_deps/juce-src/modules/juce_core/juce_core.h'), 2],
    ['a layout "protected" glob', e('design/ref.md'), 2],
    ['a worktree file is judged in the worktree', runHook(hookFile, dir, editOf(join(wt, 'src/dsp/Svf.cpp'))).status, 0],
    ['a worktree\'s vendored folder', runHook(hookFile, dir, editOf(join(wt, 'third_party/lib/lib.h'))).status, 2],
    ['another project is not ours', runHook(hookFile, dir, editOf(join(dirname(dir), 'elsewhere/JUCE/x.h'))).status, 0],
    ['build/ is the build output by default', e('build/report.md'), 2],
  ];
  return [...rows, ['a judge writes no file (the write trap)', writtenSince(dir, before).join(','), '']];
}

// KWB-431: script files that write, or only read, the evidence file build/evidence/s1/run.txt
const scriptFiles: Readonly<Record<string, string>> = {
  'tools/rewrite.py': "import sys, json\nout = sys.argv[1]\nr = json.load(open('build/evidence/s1/run.txt'))\njson.dump(r, open(out, 'w'))\n",
  'tools/rewrite.mjs': "import fs from 'node:fs';\nfs.writeFileSync(process.argv[2], 'x');\n",
  'tools/reread.py': "import json\nr = json.load(open('build/evidence/s1/run.txt'))\nopen('out/scratch/copy.json', 'w').write(str(r))\n",
  'tools/fixed.py': "open('build/evidence/s1/run.txt', 'w').write('x')\n",
  'out/scratch/run.sh': '#!/bin/sh\ncd "$(dirname "$0")/../.."\nEV=build/evidence/s1\necho x > $EV/run.txt\n',
  // KWB-517: the report writer that lists an evidence path as a string, and the one that writes it through a loop
  'tools/report.py': "import json\nout = pick_output()\ndoc = {'side_by_sides': ['build/evidence/s1/run.txt']}\nwith open(out, 'w') as f:\n    json.dump(doc, f)\n",
  'tools/report_bad.py': "for name in ['build/evidence/s1/run.txt']:\n    open(name, 'w').write('x')\n",
  'out/scratch/fresh.sh': '#!/bin/sh\ncd "$(dirname "$0")/../.."\necho x > build/evidence/s2/new.txt\n',
};

// A layout that names its build output as out/ may write build/ (a report, pictures); out/ and build/_deps stay read-only.
function buildOutputRows(hookFile: string): VerdictRow[] {
  const dir = scratchProject({ 'src/a.cpp': '//\n', 'build/evidence/s1/run.txt': 'measured\n', ...scriptFiles },
    { folders: {}, concepts: {}, buildOutput: ['out/**'], writeOnce: ['build/evidence/**'] });
  git(dir, 'init', '-q');
  const e = (file: string): number | null => runHook(hookFile, dir, editOf(join(dir, file))).status;
  const w = (file: string): number | null => runHook(hookFile, dir, { tool_name: 'Write', tool_input: { file_path: join(dir, file), content: 'x\n' } }).status;
  const b = (command: string): number | null => runHook(hookFile, dir, { tool_name: 'Bash', tool_input: { command }, cwd: dir }).status;
  return [
    ['build/for-you.md under buildOutput out/**', e('build/for-you.md'), 0],
    ['out/ under buildOutput out/**', e('out/lib/x.o'), 2],
    ['build/_deps stays vendored', e('build/_deps/juce-src/x.h'), 2],
    // KWB-21: evidence is written once
    ['a new evidence file by Write', w('build/evidence/s2/new.txt'), 0],
    ['a new evidence file by cp (KWB-21)', b('cp /tmp/sweep.txt build/evidence/s2/sweep.txt'), 0],
    ['a probe writing new evidence', b('probe --bank > build/evidence/s2/bank.txt'), 0],
    ['an existing evidence file overwritten', w('build/evidence/s1/run.txt'), 2],
    ['an existing evidence file edited', e('build/evidence/s1/run.txt'), 2],
    ['an existing evidence file appended', b('echo x >> build/evidence/s1/run.txt'), 2],
    ['an evidence file deleted', b('rm build/evidence/s1/run.txt'), 2],
    ['an evidence file moved away', b('mv build/evidence/s1/run.txt /tmp/'), 2],
    // KWB-431: a script's own writes are judged as a redirect's are
    ['a python script run with the evidence file as its output (KWB-431)', b('python3 tools/rewrite.py build/evidence/s1/run.txt'), 2],
    ['the same script given a new evidence file', b('python3 tools/rewrite.py build/evidence/s2/new.txt'), 0],
    ['a node script run with the evidence file as its output (KWB-431)', b('node tools/rewrite.mjs build/evidence/s1/run.txt'), 2],
    ['a python script that names the evidence file itself (KWB-431)', b('python3 tools/fixed.py'), 2],
    ['an inline program given the evidence file as its argument (KWB-431)', b("python3 - build/evidence/s1/run.txt <<'E'\nimport sys\nopen(sys.argv[1], 'w').write('x')\nE"), 2],
    ['a script that only reads the evidence file', b('python3 tools/reread.py'), 0],
    ['a script that lists the evidence path in a report and writes another file (KWB-517)', b('python3 tools/report.py'), 0],
    ['a script that writes the evidence path from a loop over a list (KWB-517)', b('python3 tools/report_bad.py'), 2],
    ['a shell script that redirects onto the evidence file (KWB-431)', b('sh out/scratch/run.sh'), 2],
    ['a shell script that writes new evidence', b('sh out/scratch/fresh.sh'), 0],
    // KWB-115: a declared build output is the project's to clear; writing into it stays refused
    ['rm -rf of a declared build folder (KWB-115)', b('rm -rf out/dev'), 0],
    ['rm -rf of its fetched sources (KWB-115)', b('rm -rf out/dev/_deps'), 0],
    ['a write into the declared build output', b('echo x > out/dev/x.h'), 2],
    ['rm of build/_deps, not declared build output', b('rm -rf build/_deps/juce-src'), 2],
    ...handedRows(b),
    ...scratchAndLoopRows(hookFile),
  ];
}

// KWB-565: a program that runs a built program, or hands its path to a function that does, while it writes a path the reader cannot
// work out (a temp copy), writes nothing under the build output; one that writes there is still refused.
function handedRows(b: (command: string) => number | null): VerdictRow[] {
  const copy = 'import sys, shutil, subprocess, tempfile\nfrom pathlib import Path\nfrom gate import judge\nwith tempfile.TemporaryDirectory() as t:\n    c = Path(t) / "w.wav"; shutil.copyfile(sys.argv[0], c)\n';
  const py = (last: string): number | null => b(`python3 - <<'E'\n${copy}${last}\nE`);
  return [
    ['a built program handed to a function that runs it (KWB-565)', py('    print(judge(Path("out/dev/prog_early"), c, Path("out/scratch/t")))'), 0],
    ['a built program run by subprocess (KWB-565)', py('    exe = "out/dev/prog_early"\n    subprocess.run([exe, c]); subprocess.check_output("out/dev/prog_other")'), 0],
    ['the same program writing a built file (KWB-565)', py('    open("out/dev/prog_early", "w").write("x")'), 2],
    ['a built path handed to a function that writes (KWB-565)', py('    from gate import save; save("out/dev/x.h")'), 2],
    ['a built path the unresolved write is made from (KWB-565)', py('    shutil.copyfile(c, judge("out/dev/x.h"))'), 2],
  ];
}

// The one scratch folder (KWB-329), work folders (KWB-328), a withdrawal (KWB-330), a loop's variable (KWB-331) and a cd inside
// an if (KWB-332), each beside the write it must still refuse.
function scratchAndLoopRows(hookFile: string): VerdictRow[] {
  const layout = { folders: {}, concepts: {}, buildOutput: ['out/**'], writeOnce: ['build/evidence/**'], workFolders: ['out/ghidra/**'],
    withdrawals: { 'build/evidence/s1/run.txt': 'held firmware bytes; the user said yes' } };
  const dir = scratchProject({ 'build/evidence/s1/run.txt': 'x\n', 'build/evidence/s2/run.txt': 'y\n' }, layout);
  git(dir, 'init', '-q');
  const w = (file: string): number | null => runHook(hookFile, dir, { tool_name: 'Write', tool_input: { file_path: join(dir, file), content: 'x\n' } }).status;
  const b = (command: string): number | null => runHook(hookFile, dir, { tool_name: 'Bash', tool_input: { command }, cwd: dir }).status;
  // KWB-381: where git ignores build/ and not out/, stay-inside advises build/scratch, so protect-vendor must let it be written
  const ignoring = scratchProject({ '.gitignore': 'build/\n' }, { folders: {}, concepts: {} });
  git(ignoring, 'init', '-q');
  const adv = (file: string): number | null => runHook(hookFile, ignoring, { tool_name: 'Write', tool_input: { file_path: join(ignoring, file), content: 'x\n' } }).status;
  return [
    ['KWB-381: the git-ignored scratch folder stay-inside advises under build/ is writable', adv('build/scratch/probe.py'), 0],
    ['KWB-381: and the rest of build/ beside it is still the build\'s', adv('build/other/probe.py'), 2],
    ['KWB-329: a scratch file in out/scratch, where stay-inside sends it', w('out/scratch/probe.py'), 0],
    ['KWB-328: a tool writing in a work folder under the build output', b('echo done > out/ghidra/blind/p1.txt'), 0],
    ['KWB-328: and beside it, the build output itself', b('echo x > out/dev/CMakeCache.txt'), 2],
    ['KWB-330: rm of a withdrawn evidence file', b('rm build/evidence/s1/run.txt'), 0],
    ['KWB-330: rm of evidence no withdrawal names', b('rm build/evidence/s2/run.txt'), 2],
    ['KWB-330: a withdrawn file overwritten, not removed', w('build/evidence/s1/run.txt'), 2],
    ["KWB-331: a loop's ln into the build output", b('W=/x; for d in a b; do ln -sfn $W/$d out/dev/$d; done'), 2],
    ['KWB-332: a redirect after `then cd ../..` lands in build/', b('cd out/release && true; if true; then cd ../.. && echo x > build/W13/cases-1.txt; fi'), 0],
  ];
}

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  return verdicts('protect-vendor', [...routeRows(), ...repoRows(hookFile), ...buildOutputRows(hookFile)]);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'protect-vendor', hook, selftest);
