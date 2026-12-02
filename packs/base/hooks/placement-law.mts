// PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash; every route, lib/writes.mts): every kind of thing goes in its one place, so the rules for
// it load. layout.kinds says what goes where; a kind may name file patterns ("**/*.wgsl") and a
// content pattern (processBlock, wgpu calls, paint(Graphics)). A file of that kind, or an edit that
// ADDS that content, outside the kind's concept folders is refused. Content is read in C, C++ and shader files, or in the
// kind's own "extensions" (a TypeScript kind: [".ts", ".tsx"]; KWB-36). `--selftest` proves it.
// A judge on the hook contract (typescript order W4): hook(event, ctx) returns its Verdict and writes nothing.
import { extname, join } from 'node:path';
import { matchesAny } from './lib/glob.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { toJson } from './lib/json.mts';
import { conceptGlobs, readLayout } from './lib/layout.mts';
import { claudeRoot, insideProject, relInCheckout } from './lib/project.mts';
import { put, runHook, scratchProject, snapshot, verdicts, writeOf, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook, Layout, LayoutKind } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { writesOf } from './lib/writes.mts';
import { fileURLToPath } from 'node:url';

const CODE: ReadonlySet<string> = new Set(['.c', '.cc', '.cpp', '.cxx', '.h', '.hh', '.hpp', '.mm', '.m', '.wgsl', '.metal', '.hlsl']);

/** A kind of thing as layout.json writes it: its `content` is a regex source (types.d.mts types it as a boolean: proposed `string`). */
export interface PlacedKind { what?: string; in?: string; concepts?: readonly string[]; content?: string; files?: readonly string[]; extensions?: readonly string[] }
/** The part of a layout this law reads. */
export interface PlacementLayout {
  folders?: Layout['folders'];
  concepts?: Layout['concepts'];
  kinds?: Readonly<Record<string, PlacedKind>>;
}
/** Where a misplaced thing belongs. */
export interface Misplaced { name: string; kind: PlacedKind; where: string; globs: string[] }

/** The layout's kinds with `content` read as text, whatever types.d.mts says it is. */
function placementOf(layout: Layout): PlacementLayout {
  const kinds = Object.entries<LayoutKind>(layout.kinds ?? {}).map(([name, kind]): [string, PlacedKind] => {
    const content: unknown = kind.content;
    return [name, { ...kind, content: typeof content === 'string' ? content : undefined }];
  });
  return { folders: layout.folders, concepts: layout.concepts, kinds: Object.fromEntries(kinds) };
}

const home = (layout: PlacementLayout, kind: PlacedKind): string[] =>
  (kind.concepts ?? []).flatMap((c) => conceptGlobs({ folders: layout.folders ?? {}, concepts: layout.concepts ?? {} }, c) ?? []);
const where = (layout: PlacementLayout, kind: PlacedKind): string => (kind.in ? layout.folders?.[kind.in]?.path ?? kind.in : '');

// A scratch folder holds a session's throwaway files: there a name says nothing, and a file is the tests kind only when it holds
// a test, a test framework's call or definition (KWB-327: a script printing a target list, named test_targets.py, was refused)
const SCRATCH = /(?:^|\/)scratch\//;
const HOLDS_A_TEST = /\b(?:import\s+pytest|from\s+pytest|import\s+unittest|unittest\.TestCase|def\s+test_\w*\s*\(|TEST(?:_CASE|_F|_P)?\s*\(|#\[test\]|func\s+Test\w*\s*\(|(?:describe|it|test)\s*\(\s*['"`])/;
const nameSays = (name: string, rel: string, after: string): boolean => name !== 'tests' || !SCRATCH.test(rel) || HOLDS_A_TEST.test(after);

export function misplaced(layout: PlacementLayout, rel: string, before: string, after: string): Misplaced | null {
  for (const [name, kind] of Object.entries(layout.kinds ?? {})) {
    const globs = home(layout, kind);
    if (globs.length === 0 || matchesAny(rel, globs)) continue;
    const byName = kind.files && matchesAny(rel, kind.files) && before === '' && nameSays(name, rel, after);
    let byContent = false;
    if (kind.content && (kind.extensions ? kind.extensions.includes(extname(rel)) : CODE.has(extname(rel)))) {
      const re = new RegExp(kind.content);
      byContent = re.test(after) && !re.test(before);
    }
    if (byName || byContent) return { name, kind, where: where(layout, kind), globs };
  }
  return null;
}

function refusalOf(rel: string, hit: Misplaced): string {
  return `BLOCKED by placement-law: ${rel} holds ${hit.kind.what} (kind "${hit.name}").\n` +
    `That goes in ${hit.where}/, where its rules load (${hit.globs.join(', ')}).\n` +
    'Put it there instead. If it truly belongs elsewhere, ask the user to change .claude/layout.json, then `node .claude/tools/kit.mjs update`.\n';
}

export const hook: Hook = (event, ctx) => {
  for (const w of writesOf(event, ctx.cwd, ctx.env)) {
    if (w.op === 'delete' || !insideProject(ctx.projectDir, w.path, ctx.cwd)) continue;
    const rel = relInCheckout(ctx.projectDir, w.path, ctx.cwd);
    // an unknown result (a program's output) is judged by name only
    const hit = misplaced(placementOf(readLayout(claudeRoot(ctx.projectDir, w.path, ctx.cwd))), rel, w.before ?? '', w.after ?? w.before ?? '');
    if (hit) return refuse(refusalOf(rel, hit));
  }
  return pass;
};

/** A shader belongs in the painter folder: judged from the worktree's checkout, a new .wgsl in painter passes and one in the core folder is refused. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a shader in the painter folder of the worktree', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/src/painter/shaders/glow.wgsl', content: '@fragment fn fs() {}' } }, want: 0 },
    { label: 'a shader in the core folder of the worktree', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/src/core/glow.wgsl', content: '@fragment fn fs() {}' } }, want: 2 },
  ],
};

const SELFTEST_LAYOUT: PlacementLayout = {
  folders: { audio: { path: 'src/audio' }, painter: { path: 'src/painter' }, tests: { path: 'tests' }, adapters: { path: 'api/adapters' } },
  concepts: { audio: ['audio'], painter: ['painter'], tests: ['tests'], adapters: ['adapters'] },
  kinds: {
    'audio-entry': { what: 'processBlock', in: 'audio', concepts: ['audio', 'tests'], content: '\\bprocessBlock\\s*\\(' },
    shader: { what: 'WGSL', in: 'painter', concepts: ['painter'], files: ['**/*.wgsl'] },
    tests: { what: 'tests', in: 'tests', concepts: ['tests'], files: ['**/test_*.*'] },
    'db-gateway': { what: 'the database driver', in: 'adapters', concepts: ['adapters'], content: "from\\s+'mongodb'", extensions: ['.ts'] },
  },
};

export function selftest(): number {
  const layout = SELFTEST_LAYOUT;
  const cases = [
    ['processBlock added outside audio', misplaced(layout, 'src/app/Helper.cpp', '', 'void processBlock (A& b) {}') !== null],
    ['processBlock in audio is fine', misplaced(layout, 'src/audio/Engine.cpp', '', 'void processBlock (A& b) {}') === null],
    ['processBlock already there is not re-judged', misplaced(layout, 'src/app/Old.cpp', 'processBlock (x);', 'processBlock (x); y();') === null],
    ['a new shader outside painter', misplaced(layout, 'src/app/glow.wgsl', '', 'fn main() {}') !== null],
    ['a shader in painter is fine', misplaced(layout, 'src/painter/glow.wgsl', '', 'fn main() {}') === null],
    ['a comment in docs is not code', misplaced(layout, 'docs/notes.md', '', 'processBlock (x)') === null],
    ['a kind with its own extensions: the driver in a handler (KWB-36)', misplaced(layout, 'api/handlers/user.ts', '', "import { MongoClient } from 'mongodb';") !== null],
    ['the driver in the adapters is fine', misplaced(layout, 'api/adapters/db.ts', '', "import { MongoClient } from 'mongodb';") === null],
    ['a kind with extensions leaves other files alone', misplaced(layout, 'api/handlers/notes.md', '', "from 'mongodb'") === null],
    ['KWB-327: a test_ script in a scratch folder that holds no test', misplaced(layout, 'build/scratch/test_targets.py', '', 'print(1)\n') === null],
    ['KWB-327: a pytest file in a scratch folder still goes to tests/', misplaced(layout, 'build/scratch/test_x.py', '', 'import pytest\n') !== null],
    ['KWB-327: a test_ file outside a scratch folder is still judged by its name', misplaced(layout, 'src/test_x.py', '', 'print(1)\n') !== null],
  ] as const;
  // the hook itself, through the runner, on a project with that layout: the law reads layout.json, and the judge writes nothing
  const dir = scratchProject({ 'src/audio/Engine.cpp': '// engine\n' });
  put(join(dir, '.claude/layout.json'), toJson(layout));
  const before = snapshot(dir);
  const hookFile = fileURLToPath(import.meta.url);
  const run = (file: string, content: string): number | null => runHook(hookFile, dir, writeOf(join(dir, file), content)).status;
  return verdicts('placement-law', [
    ...cases.map(([label, ok]): [string, boolean, boolean] => [label, ok, true]),
    ['the hook refuses processBlock outside audio', run('src/app/Helper.cpp', 'void processBlock (A& b) {}'), 2],
    ['the hook lets it into audio', run('src/audio/New.cpp', 'void processBlock (A& b) {}'), 0],
    ['a judge writes no file (the write trap)', writtenSince(dir, before).join(','), ''],
  ]);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'placement-law', hook, selftest);
