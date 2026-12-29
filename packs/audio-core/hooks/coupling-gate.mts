// coupling-gate (PreToolUse, Write|Edit|MultiEdit|NotebookEdit|Bash): a change to one stateful element is not made blind to what
// hangs off it (KWB-572: a destination change cleared a switch and the page still showed it; a page did not follow a patch load).
//   - a write to a chart the coupling map draws is refused unless it is exactly what the map draws;
//   - a write that declares a new stateful element (select, lamp, screen, tab, switch, list, page) with no row is refused;
//   - an edit that touches a mapped element is told that element's trace and what to cite;
//   - a `step finish`, and a landing, are refused until build.md or a commit message cites every touched element and what it
//     reaches: `couplings: checked <ids>`. A landing is also refused while the project's suite does not run coupling.mjs.
// Judges only; it writes no file. `--selftest` proves it (lib/coupling-selftest.mts).
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readText } from './lib/files.mts';
import { gitOut } from './lib/git-run.mts';
import { matchesAny } from './lib/glob.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { landingsOf } from './lib/landings.mts';
import { codeFolders, readLayout } from './lib/layout.mts';
import { checkoutRoot, claudeRoot, insideProject, relInCheckout } from './lib/project.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import { stepFinishes } from './lib/step-finish.mts';
import type { Env, FileWrite, Hook, HookContext, HookEvent } from './lib/types.d.mts';
import { pass, refuse, say } from './lib/verdict.mts';
import { writesOf } from './lib/writes.mts';
import { downstream, findRow, mapPath, parseMap, readMap } from './lib/couplings.mts';
import type { Couplings, Row } from './lib/couplings.mts';
import { chartDir, chartsOf, trace } from './lib/couplings-chart.mts';
import { CODE_FILE, detect, mentions } from './lib/couplings-scan.mts';

const CITED = /couplings:\s*checked\s+([^;|\n]+)/gi;
const TESTS = /(^|\/)tests?(\/|$)/;

const changedLines = (before: string, after: string): string => {
  const was = new Set(before.split('\n'));
  const is = new Set(after.split('\n'));
  return [...after.split('\n').filter((l) => !was.has(l)), ...before.split('\n').filter((l) => !is.has(l))].join('\n');
};

/** The rows a change to one file touches: those its changed lines name, or the one row that file is the code of. */
function touchedRows(map: Couplings, rel: string, changed: string): Row[] {
  if (!changed.trim()) return [];
  const named = map.couplings.filter((r) => mentions(r, changed));
  if (named.length) return named;
  const own = map.couplings.filter((r) => r.code?.includes(rel));
  return own.length === 1 ? own : [];
}

interface Judged { refusals: string[]; touched: Map<string, Couplings> }

function judgeWrite(w: FileWrite, ctx: HookContext, out: Judged): void {
  const root = claudeRoot(ctx.projectDir, w.path, ctx.cwd);
  const rel = relInCheckout(ctx.projectDir, w.path, ctx.cwd);
  if (rel.startsWith('.claude/')) return;
  const { map } = readMap(root);
  if (map && rel.startsWith(`${chartDir(map)}/`) && rel.endsWith('.mmd')) {
    if (w.after !== chartsOf(map).get(rel) && w.op !== 'delete')
      out.refusals.push(`${rel} is drawn from the coupling map: change ${mapPath(root)}, then run node .claude/tools/coupling.mjs charts`);
    return;
  }
  const folders = codeFolders(readLayout(root)).filter((f) => !TESTS.test(f));
  if (!CODE_FILE.test(rel) || TESTS.test(rel) || !matchesAny(rel, (folders.length ? folders : ['src']).map((f) => `${f}/**`))) return;
  const after = w.after ?? '';
  const had = new Set(detect(map, w.before ?? '').map((e) => e.name));
  for (const e of detect(map, after)) if (!had.has(e.name) && !(map && findRow(map, e.name)))
    out.refusals.push(`${rel} declares "${e.name}" (${e.kind}), a new stateful element with no row in ${mapPath(root)}: add its row first `
      + '(what it resets, indexes and shows, and whether it follows a patch load; the trace-couplings skill)');
  if (map) for (const row of touchedRows(map, rel, changedLines(w.before ?? '', after))) out.touched.set(row.element, map);
}

const git = (root: string, env: Env, ...args: string[]): string => gitOut(args, { cwd: root, env }) ?? '';

/** What a range of changes owes: each touched element and all it reaches. */
function owedBy(map: Couplings, root: string, env: Env, range: string): string[] {
  const rows = git(root, env, 'diff', '--name-only', '--no-renames', range).split('\n').filter((f) => CODE_FILE.test(f) && !TESTS.test(f))
    .flatMap((f) => touchedRows(map, f, git(root, env, 'diff', '-U0', '--no-renames', range, '--', f)
      .split('\n').filter((l) => /^[+-](?![+-])/.test(l)).map((l) => l.slice(1)).join('\n')));
  return [...new Set(rows.flatMap((r) => [r.element, ...downstream(map, r.element).map((l) => l.to)]))].sort();
}

const citedIn = (text: string): Set<string> => new Set([...text.matchAll(CITED)]
  .flatMap((m) => (m[1] ?? '').split(/[\s,`]+/).map((w) => w.replace(/[.)\]]+$/, ''))));

function unsaid(what: string, owed: readonly string[], said: ReadonlySet<string>): string[] {
  const left = owed.filter((id) => !said.has(id));
  return left.length ? [`${what}: not cited: ${left.join(', ')}. Read each one's trace (coupling.mjs trace <element>), take it into the work, `
    + `then write in the step's making line in build.md: couplings: checked ${owed.join(', ')}`] : [];
}

const SUITE: readonly string[] = ['*CMakeLists.txt', '*.cmake', 'package.json'];

function landingFaults(event: HookEvent, ctx: HookContext): string[] {
  return landingsOf(event, ctx).flatMap(({ root, ref }) => {
    const { map } = parseMap(git(root, ctx.env, 'show', `${ref}:${mapPath(root)}`) || null, mapPath(root));
    if (!map) return [];
    const said = citedIn(`${git(root, ctx.env, 'show', `${ref}:build.md`)}\n${git(root, ctx.env, 'log', '--format=%B', `HEAD..${ref}`)}`);
    const builds = git(root, ctx.env, 'ls-tree', '-r', '--name-only', ref).split('\n').some((f) => /(^|\/)(CMakeLists\.txt|package\.json)$/.test(f));
    const unrun = builds && !git(root, ctx.env, 'grep', '-l', 'coupling.mjs', ref, '--', ...SUITE)
      ? [`landing ${ref}: the suite does not run the coupling check: register it with coupling.mjs gen (the trace-couplings skill)`] : [];
    return [...unsaid(`landing ${ref}`, owedBy(map, root, ctx.env, `HEAD...${ref}`), said), ...unrun];
  });
}

function finishFaults(event: HookEvent, ctx: HookContext): string[] {
  const command = event.tool_input?.command ?? '';
  return stepFinishes(command, event.cwd ?? ctx.cwd, ctx.env['HOME'] ?? '').flatMap(({ cwd }) => {
    const root = checkoutRoot(ctx.projectDir, join(cwd, 'x'), ctx.cwd);
    const { map } = readMap(root);
    const base = ['origin/main', 'origin/master', 'main', 'master'].map((t) => git(root, ctx.env, 'merge-base', t, 'HEAD').trim()).find(Boolean);
    if (!map || !base) return [];
    const said = citedIn(`${readText(join(root, 'build.md')) ?? ''}\n${git(root, ctx.env, 'log', '--format=%B', `${base}..HEAD`)}`);
    return unsaid('step finish', owedBy(map, root, ctx.env, base), said);
  });
}

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name === 'PostToolUse') return pass;
  const out: Judged = { refusals: [], touched: new Map() };
  for (const w of writesOf(event, event.cwd ?? ctx.projectDir, ctx.env)) if (insideProject(ctx.projectDir, w.path, ctx.cwd)) judgeWrite(w, ctx, out);
  if (event.tool_name === 'Bash') out.refusals.push(...landingFaults(event, ctx), ...finishFaults(event, ctx));
  if (out.refusals.length) return refuse(`BLOCKED by coupling-gate:\n  ${out.refusals.join('\n  ')}`);
  if (!out.touched.size) return pass;
  const traces = [...out.touched].map(([element, map]) => trace(map, element));
  const ids = [...new Set([...out.touched].flatMap(([e, map]) => [e, ...downstream(map, e).map((l) => l.to)]))].sort();
  return say({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext:
    `coupling-gate: this edit touches ${[...out.touched.keys()].join(', ')}. What it reaches belongs to this work:\n${traces.join('\n')}`
    + `Cite in the step's making line in build.md: couplings: checked ${ids.join(', ')}. The suite's test for it: coupling.map.` } });
};

export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a new element with no row is refused in the worktree', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/src/app/Page.h', content: 'juce::ComboBox dest;\n' } }, want: 2 },
    { label: 'plain code passes in the worktree', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/src/app/Page.h', content: 'int x;\n' } }, want: 0 },
  ],
};

export async function selftest(): Promise<number> {
  return (await import('./lib/coupling-selftest.mts')).selftest(fileURLToPath(import.meta.url));
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'coupling-gate', hook, selftest);
