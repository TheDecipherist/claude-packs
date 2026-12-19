// library-first: a chip is filed once, in the reference library, for every machine (KWB-443, KWB-444). Two refusals:
//   a copy in a project: a chip page, a data sheet or a circuit report written inside a project that is not the library (one
//     project kept 96 chip pages and 25 circuit reports the library held; 3 had drifted). The project keeps change-order.md and
//     code-check.md beside the reports, and what its layout names in `guards.libraryFirst.keep`. A delete passes: removing a
//     copy is the fix.
//   a chip filed again: a new `chips/<maker>/<part>/` folder in the library for a part the library already holds, by its number,
//     an alias, or the same chip under another maker's number or a package suffix (the library's own resolver answers:
//     tools/chip-plan.mjs). The fix is a seen-in row and an "Also printed as" number on the filed page (chip-plan --record); a
//     part that is truly another one says so on its page: "Distinct from: <the filed part> (why)".
//   a bank in the library: a factory bank (a .syx dump) written into the library (KWB-445). The bank stays in the eproms
//     archive; the library keeps its record (tools/bank-record.mjs: place, size, SHA-256, every copy, the sysex structure).
// A library with no resolver, or one that cannot answer, is not judged.
import { existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { contextOf, isMain, runAsHook } from './lib/hook-log.mts';
import { toJson } from './lib/json.mts';
import { filedAs, isBank, isLibrary, libraryKindOf, partFolderOf, saysDistinct } from './lib/library-paths.mts';
import { insideProject } from './lib/project.mts';
import { git, scratchProject, verdicts } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import { shellWrites } from './lib/shell-writes.mts';
import type { Hook, HookEvent, VerdictRow } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { repoOf } from './stay-inside.mts';

const WRITERS: ReadonlySet<string> = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);

interface Written { path: string; content: string | null; deletes: boolean }

/** Every file the call writes, with its new text where it can be known. */
function writesOf(event: HookEvent, cwd: string, env: Record<string, string | undefined>): Written[] {
  const input = event.tool_input ?? {};
  if (WRITERS.has(event.tool_name ?? '')) {
    const path = typeof input.file_path === 'string' ? input.file_path : input.notebook_path;
    const content = event.tool_name === 'Write' && typeof input.content === 'string' ? input.content : null;
    return typeof path === 'string' ? [{ path: resolve(cwd, path), content, deletes: false }] : [];
  }
  if (event.tool_name === 'Bash' && typeof input.command === 'string') {
    return shellWrites(input.command, cwd, env).map((w) => ({ path: resolve(cwd, w.path), content: w.content, deletes: w.op === 'delete' }));
  }
  return [];
}

const libraryHome = '~/projects/reference-library';

function copyRefusal(rel: string, kind: string): string {
  return `REFUSED by library-first: ${rel} is ${kind}, and those live only in the reference library (${libraryHome}), never as a copy `
    + 'in a project: a copy drifts from the library\'s page, and the next machine never finds it (KWB-443). Look the part or the '
    + 'machine up first (node .claude/tools/chip-search.mjs --part NUMBER), write the page in the library\'s own place '
    + '(chips/<maker>/<part>/, service-manuals/<brand>/<model>/circuits/) and cite its path here. A project keeps only '
    + 'change-order.md and code-check.md beside the reports, and what its layout names in guards.libraryFirst.keep.';
}

function bankRefusal(rel: string): string {
  return `REFUSED by library-first: ${rel} is a factory bank, and banks stay in the eproms archive, never in the library's `
    + 'repository: another maker\'s presets are kept as a record, never as bytes (KWB-445). Put the file in the archive beside '
    + 'the machine\'s other files, then node tools/bank-record.mjs <the archive file> --brand <brand> --model <model> writes '
    + 'its record (banks/<brand>/<model>/), and refuses a bank already recorded under another machine.';
}

function againRefusal(rel: string, part: string, filed: { status: string; part?: string; path?: string }): string {
  const how = filed.status === 'filed' ? 'the same number' : 'the same chip under another maker\'s number or a package suffix';
  return `REFUSED by library-first: ${rel} would file ${part} again: the library holds it as ${filed.part} (${filed.path}/), ${how} `
    + '(KWB-444). Nothing is read or converted again: record the machine on that page, node tools/chip-plan.mjs <parts list> '
    + '--record project=,brand=,model=,commit= (it writes the seen-in row and adds the number as "Also printed as:"). If '
    + `${part} is truly another part, write its page with a line "Distinct from: ${filed.part} (why)".`;
}

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name !== 'PreToolUse') return pass;
  const cwd = event.cwd ?? ctx.cwd;
  const root = ctx.projectDir;
  const projectIsLibrary = isLibrary(root);
  const keep = ((ctx.layout as { guards?: { libraryFirst?: { keep?: string[] } } } | null)?.guards?.libraryFirst?.keep) ?? [];
  for (const w of writesOf(event, cwd, ctx.env)) {
    if (w.deletes) continue;
    if (!projectIsLibrary && insideProject(root, w.path, cwd)) {
      const kind = libraryKindOf(root, w.path, keep);
      if (kind) return refuse(copyRefusal(relative(root, w.path), kind));
      continue;
    }
    const library = projectIsLibrary && insideProject(root, w.path, cwd) ? root : repoOf(w.path);
    if (!library || !isLibrary(library)) continue;
    if (isBank(w.path)) return refuse(bankRefusal(relative(library, w.path)));
    const target = partFolderOf(library, w.path);
    if (!target || existsSync(target.folder)) continue;
    const filed = filedAs(library, target.part);
    if (!filed || filed.status === 'new' || filed.path === relative(library, target.folder)) continue;
    if (saysDistinct(w.content, filed.part ?? '')) continue;
    return refuse(againRefusal(relative(library, w.path), target.part, filed));
  }
  return pass;
};

/** A copy kept in the worktree is judged as one in the project, and the worktree's own code passes. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a chip page in the worktree', event: { hook_event_name: 'PreToolUse', cwd: '{wt}', tool_name: 'Write', tool_input: { file_path: '{wt}/docs/circuits/chips/AK4393.md', content: '# AK4393\n' } }, want: 2 },
    { label: 'code in the worktree', event: { hook_event_name: 'PreToolUse', cwd: '{wt}', tool_name: 'Write', tool_input: { file_path: '{wt}/src/a.cpp', content: 'x' } }, want: 0 },
  ],
};

export function selftest(): number {
  const project = scratchProject({ 'src/a.cpp': 'a\n' });
  const library = scratchProject({
    'chips/jrc/njm4580/NJM4580.md': '# NJM4580: audio dual op amp\n',
    // a stand-in for the library's resolver: a 4580 by any maker is the filed NJM4580, anything else new
    'tools/chip-plan.mjs': "const n = process.argv[process.argv.indexOf('--part') + 1];\n"
      + "console.log(JSON.stringify([/4580/.test(n) ? { status: n === 'NJM4580' ? 'filed' : 'variant', part: 'NJM4580', path: 'chips/jrc/njm4580' } : { status: 'new' }]));\n",
  });
  git(library, 'init', '-q');
  const keeper = scratchProject({ '.claude/layout.json': toJson({ folders: {}, concepts: {}, guards: { libraryFirst: { keep: ['docs/circuits/laws.md'] } } }) });
  const blind = scratchProject({ 'chips/x/.keep': '' });
  git(blind, 'init', '-q');
  const stops = (root: string, ev: Record<string, unknown>): boolean => {
    const v = hook({ hook_event_name: 'PreToolUse', cwd: root, ...ev }, contextOf({ projectDir: root, cwd: root, env: { CLAUDE_PROJECT_DIR: root } }));
    return !(v instanceof Promise) && v.code === 2;
  };
  const write = (file_path: string, content = '# page\n'): Record<string, unknown> => ({ tool_name: 'Write', tool_input: { file_path, content } });
  const bash = (command: string): Record<string, unknown> => ({ tool_name: 'Bash', tool_input: { command } });
  const page = (dir: string, folder: string, name: string): string => join(dir, 'chips', 'jrc', folder, `${name}.md`);
  const rows: VerdictRow[] = [
    ['a chip page in a project stops it', stops(project, write(join(project, 'docs/circuits/chips/AK4393.md'))), true],
    ['a circuit report in a project stops it', stops(project, write(join(project, 'docs/circuits/main-1.md'))), true],
    ['a netlist in a project stops it', stops(project, write(join(project, 'docs/circuits/netlists/vcf.cir'))), true],
    ['a data sheet in a project stops it', stops(project, write(join(project, 'docs/datasheets/AK4393.md'))), true],
    ['an edit of a copy already there stops it', stops(project, { tool_name: 'Edit', tool_input: { file_path: join(project, 'docs/circuits/s-1.md'), old_string: 'a', new_string: 'b' } }), true],
    ['a heredoc of a chip page in a project stops it', stops(project, bash("cat > docs/chips/NE5532.md <<'E'\n# NE5532\nE")), true],
    ['the change order passes', stops(project, write(join(project, 'docs/circuits/change-order.md'))), false],
    ['the code check passes', stops(project, write(join(project, 'docs/circuits/code-check.md'))), false],
    ['a file the layout keeps passes', stops(keeper, write(join(keeper, 'docs/circuits/laws.md'))), false],
    ['code in a folder named chips passes', stops(project, write(join(project, 'src/engines/chips/sid.cpp'))), false],
    ['removing a copy passes', stops(project, bash('rm docs/circuits/chips/AK4393.md docs/circuits/main-1.md')), false],
    ['a new part in the library passes', stops(project, write(join(library, 'chips/hitachi/hd6417750/HD6417750.md'))), false],
    ['a page in a part folder already there passes', stops(project, write(page(library, 'njm4580', 'NJM4580'))), false],
    ['the same chip under another number, filed again, stops it', stops(project, write(page(library, 'jrc4580', 'JRC4580'))), true],
    ['the same, from a session in the library, stops it', stops(library, write(page(library, 'jrc4580', 'JRC4580'))), true],
    ['the same through the shell stops it', stops(project, bash(`mkdir -p ${join(library, 'chips/jrc/jrc4580')} && echo x > ${page(library, 'jrc4580', 'JRC4580')}`)), true],
    ['a page that says it is another part passes', stops(project, write(page(library, 'jrc4580', 'JRC4580'), '# JRC4580\n\nDistinct from: NJM4580 (another die)\n')), false],
    ['a library with no resolver is not judged', stops(project, write(join(blind, 'chips/jrc/jrc4580/JRC4580.md'))), false],
    ['a bank copied into the library stops it', stops(project, bash(`cp D-50.syx ${join(library, 'banks/roland/d-50/D-50.syx')}`)), true],
    ['a bank written in the library from a session there stops it', stops(library, write(join(library, 'banks/roland/d-50/D-50.SYX'))), true],
    ['a bank\'s record in the library passes', stops(project, write(join(library, 'banks/roland/d-50/D-50.md'))), false],
    ['a session in the library writes its own reports', stops(library, write(join(library, 'service-manuals/roland/x/circuits/main-1.md'))), false],
  ];
  return verdicts('library-first', rows);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'library-first', hook, selftest);
