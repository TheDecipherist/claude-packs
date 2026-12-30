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
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { matchesAny } from './lib/glob.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { foldersOfKind, readLayout, scratchFolder } from './lib/layout.mts';
import { advisedScratch } from './lib/scratch-advice.mts';
import { claudeRoot, insideProject, relInCheckout } from './lib/project.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Env, Hook, HookEvent, Layout, WriteOp } from './lib/types.d.mts';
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
// (the scratch folder itself too: a script that names it and writes into it is read as writing the folder, KWB-635)
const writable = (rel: string, layout: Layout, root: string, env: Env): boolean => {
  const scratch = advisedScratch(root, layout, env);
  return rel === scratch || rel.startsWith(`${scratch}/`) || matchesAny(rel, stringsOf(layout.workFolders));
};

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

export async function selftest(): Promise<number> {
  return (await import('./lib/protect-vendor-selftest.mts')).selftest(fileURLToPath(import.meta.url), hitOf);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'protect-vendor', hook, selftest);
