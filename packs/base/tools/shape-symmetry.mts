#!/usr/bin/env node
// The generated gate shape_symmetry (the shape law, 0.9.0). For every MANY concept in design/shape.json:
//   members: every instance has the same set of members (the concept's `symmetry.members` command, run once per instance,
//            prints that instance's members one per line; {i} is replaced by the instance);
//   swap:    every unordered pair, all N·(N-1)/2 of them, swaps the same (`symmetry.swap`, {i} and {j} replaced, exit 0).
// The project only declares the commands in shape.json; this file never holds a project's test. It was the instances-by-index
// swap check, which a folder list scoped to the engine and which let a world-side difference through.
//
//   node .claude/tools/shape-symmetry.mjs run <concept> [--dir <root>]     the gate for one concept (what the generated test calls)
//   node .claude/tools/shape-symmetry.mjs gen --cmake <out.cmake> [--dir <root>]   add_test lines, one per many concept
//   node .claude/tools/shape-symmetry.mjs gen --list [--dir <root>]        "<name>\t<command>" lines, for any other build system
//   node .claude/tools/shape-symmetry.mjs --selftest
// The kit's CLI runs the same: `node .claude/tools/kit.mjs symmetry run|gen ...`.
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureDir, put, readText, slash } from '../hooks/lib/files.mts';
import { isMain } from '../hooks/lib/hook-log.mts';
import { parseJson } from '../hooks/lib/json.mts';

const SELF = fileURLToPath(import.meta.url);
const TIMEOUT_S = 600;

/** A concept's `symmetry` block: the commands the project declares (types.d.mts types it as a list; it is this object). */
export interface SymmetryBlock { members?: string; swap?: string; instances?: string; first?: number }
/** One concept of design/shape.json, as this gate reads it. */
/** A concept's row as this tool reads it; `owns` is a list or one string, as manifests write both (KWB-352). */
export interface SymConcept { shape?: string; count?: number; owns?: readonly string[] | string; symmetry?: SymmetryBlock }
const ownsText = (owns: SymConcept['owns']): string => (typeof owns === 'string' ? owns : (owns ?? []).join(', '));
export interface SymManifest { concepts?: Record<string, SymConcept> }
/** What `gen` is asked for. */
export interface GenerateOptions { cmake?: string; list?: boolean }
type Log = (line: string) => void;

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export function readManifest(root: string): SymManifest {
  const text = readText(join(root, 'design', 'shape.json'));
  if (text === null) throw new Error(`no design/shape.json in ${root} (every project declares its concepts there: one or many)`);
  const shape = parseJson<SymManifest>(text);
  if (shape === null) throw new Error(`design/shape.json in ${root} is not JSON`);
  return shape;
}

export const manyConcepts = (shape: SymManifest): string[] => Object.entries(shape.concepts ?? {}).filter(([, c]) => c.shape === 'many').map(([name]) => name);
export const testName = (concept: string): string => `shape_symmetry.${concept}`;

interface Ran { line: string; code: number; out: string; err: string }

const sh = (cmd: string, root: string, vars: { i?: number; j?: number }): Ran => {
  const line = cmd.replace(/\{([ij])\}/g, (_, k: 'i' | 'j') => String(vars[k]));
  const r = spawnSync(line, { shell: true, cwd: root, encoding: 'utf8', timeout: TIMEOUT_S * 1000, maxBuffer: 64 << 20 });
  return { line, code: r.status ?? (r.error ? 127 : 1), out: r.stdout ?? '', err: `${r.stderr ?? ''}${r.error ? r.error.message : ''}` };
};
const tail = (text: string, n = 4): string => text.trim().split('\n').filter(Boolean).slice(-n).map((l) => `\n      ${l}`).join('');

// The instances, in order: count from the concept (many(N)), or the symmetry block's `instances` command (many, no fixed N).
function instancesOf(name: string, concept: SymConcept, sym: SymmetryBlock, root: string): number[] {
  let n = concept.count;
  if (n === undefined && sym.instances) {
    const r = sh(sym.instances, root, {});
    n = r.code === 0 ? Number(r.out.trim()) : NaN;
    if (!Number.isInteger(n)) throw new Error(`${name}: the instances command "${sym.instances}" printed no count (exit ${r.code})`);
  }
  if (n === undefined || !Number.isInteger(n) || n < 1) throw new Error(`${name} is many with no count: give it "count": N, or "symmetry": { "instances": "<command printing N>" }`);
  const first = sym.first ?? 0;
  return Array.from({ length: n }, (_, k) => first + k);
}

const ALL_PAIRS_UP_TO = 8;
const SPREAD = 8;
function swapPairs(ids: readonly number[]): [number, number][] {
  const head = ids[0] ?? 0;
  if (ids.length <= ALL_PAIRS_UP_TO) return ids.flatMap((a, x) => ids.slice(x + 1).map((b): [number, number] => [a, b]));
  const step = (ids.length - 1) / SPREAD;
  return [...new Set(Array.from({ length: SPREAD }, (_, k) => Math.round((k + 1) * step)))].map((x): [number, number] => [head, ids[x] ?? head]);
}

// Runs the gate for one concept; prints every reading; returns 0 (same) or 1 (red).
export function runConcept(root: string, name: string, log: Log = console.log): number {
  const shape = readManifest(root);
  const concept = shape.concepts?.[name];
  const head = `shape_symmetry ${name}`;
  if (!concept) { log(`${head}: RED: no concept "${name}" in design/shape.json`); return 1; }
  if (concept.shape !== 'many') { log(`${head}: RED: "${name}" is ${concept.shape}, not many; only a many concept has symmetry`); return 1; }
  const sym = concept.symmetry;
  if (!sym?.members || !sym?.swap) {
    log(`${head}: RED: "${name}" is many but design/shape.json gives it no symmetry block. Add "symmetry": { "members": "<command printing instance {i}'s members, one per line>", "swap": "<command: exit 0 when instances {i} and {j} swap the same>" }`);
    return 1;
  }
  let ids: number[];
  try { ids = instancesOf(name, concept, sym, root); } catch (e) { log(`${head}: RED: ${messageOf(e)}`); return 1; }
  log(`${head}: ${ids.length} instances (${ids.join(', ')}); owns: ${ownsText(concept.owns) || '(not listed)'}`);
  let red = 0;

  // (a) members
  const sets = new Map<number, Set<string>>();
  for (const i of ids) {
    const r = sh(sym.members, root, { i });
    const members = new Set(r.out.split('\n').map((l) => l.trim()).filter(Boolean));
    if (r.code !== 0) { red += 1; log(`  members ${i}: RED: "${r.line}" exited ${r.code}${tail(r.err || r.out)}`); continue; }
    if (members.size === 0) { red += 1; log(`  members ${i}: RED: "${r.line}" printed no members`); continue; }
    sets.set(i, members);
    log(`  members ${i}: ${members.size}`);
  }
  let diffs = 0;
  const against = ids.length > ALL_PAIRS_UP_TO ? [...sets].slice(0, 1) : [...sets];
  // Identical to the first means identical to each other, so many instances cost one pass, not N squared (0.22.0).
  // both ways: what one holds that the other lacks, either side (KWB-353: against the first only, a member the first holds and a
  // later instance lacks never showed, 308 against 309 read GREEN)
  const firstOnly = ids.length > ALL_PAIRS_UP_TO;   // every pair otherwise comes up both ways by itself
  for (const [i, mine] of sets) for (const [j, theirs] of against) {
    if (i === j) continue;
    const ways: [number, number, Set<string>, Set<string>][] = firstOnly ? [[i, j, mine, theirs], [j, i, theirs, mine]] : [[i, j, mine, theirs]];
    for (const [has, lacker, a, b] of ways) {
      const lacks = [...a].filter((m) => !b.has(m)).sort();
      if (lacks.length) { diffs += 1; log(`  members DIFFER: instance ${has} has ${lacks.join(', ')} that instance ${lacker} lacks`); }
    }
  }
  if (diffs) red += 1;
  else if (sets.size === ids.length) log(`  members: every instance has the same ${sets.values().next().value?.size ?? 0} members`);

  // (b) swap: every unordered pair of a few instances; of many, the first against an even spread (testing thousands of the same control
  // is a complete waste of time; `members` above already read every one)
  let pairs = 0, differ = 0;
  const chosen = swapPairs(ids);
  for (const [i, j] of chosen) {
    const r = sh(sym.swap, root, { i, j });
    pairs += 1;
    if (r.code === 0) log(`  swap ${i}<->${j}: same`);
    else { differ += 1; log(`  swap ${i}<->${j}: DIFFERS: "${r.line}" exited ${r.code}${tail(r.out + r.err)}`); }
  }
  const want = chosen.length;
  log(ids.length > ALL_PAIRS_UP_TO ? `  swap: ${pairs} pairs checked (a spread of N = ${ids.length}), ${differ} differ` : `  swap: ${pairs} pairs checked (N·(N-1)/2 = ${want} for N = ${ids.length}), ${differ} differ`);
  if (differ || pairs !== want) red += 1;
  log(`${head}: ${red ? 'RED' : 'GREEN'}`);
  return red ? 1 : 0;
}

// One test per many concept. A many concept with no symmetry block still gets its test, which is red until it has one.
export function generate(root: string, { cmake, list }: GenerateOptions = {}, log: Log = console.log): number {
  const shape = readManifest(root);
  const names = manyConcepts(shape);
  const abs = resolve(root);
  const argv = (n: string): string[] => [process.execPath, SELF, 'run', n, '--dir', abs];
  if (list) for (const n of names) log(`${testName(n)}\t${argv(n).map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ')}`);
  if (cmake) {
    const q = (s: string): string => `"${slash(s).replace(/"/g, '\\"')}"`;
    const lines = [
      '# Generated by claude-packs (shape-symmetry.mjs gen) from design/shape.json at configure time. Never edit, never commit:',
      '# a change to the manifest re-runs the configure step, which writes this file again.',
      `set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS ${q(join(abs, 'design', 'shape.json'))})`,
      ...names.flatMap((n) => [
        `add_test(NAME ${testName(n)} COMMAND ${argv(n).map(q).join(' ')})`,
        `set_tests_properties(${testName(n)} PROPERTIES LABELS shape_symmetry TIMEOUT 3600)`,
      ]),
      '',
    ];
    ensureDir(dirname(resolve(cmake)));
    put(resolve(cmake), lines.join('\n'));
    const none = names.filter((n) => !shape.concepts?.[n]?.symmetry);
    log(`shape_symmetry: ${names.length} test(s) in ${cmake}: ${names.map(testName).join(', ') || '(no many concept)'}${none.length ? `; red until they have a symmetry block: ${none.join(', ')}` : ''}`);
  }
  return 0;
}

interface Args extends GenerateOptions { rest: string[]; dir: string }

function args(argv: readonly string[], defaultDir: string): Args {
  const o: Args = { rest: [], dir: defaultDir };
  for (let k = 0; k < argv.length; k += 1) {
    if (argv[k] === '--dir') o.dir = argv[++k] ?? o.dir;
    else if (argv[k] === '--cmake') o.cmake = argv[++k];
    else if (argv[k] === '--list') o.list = true;
    else o.rest.push(argv[k] ?? '');
  }
  o.dir = resolve(o.dir);
  return o;
}

export const USAGE = `usage: shape-symmetry run <concept> [--dir <root>]
       shape-symmetry gen --cmake <out.cmake> | --list [--dir <root>]
In CMakeLists.txt (configure time):
  execute_process(COMMAND node \${CMAKE_SOURCE_DIR}/.claude/tools/shape-symmetry.mjs gen --dir \${CMAKE_SOURCE_DIR}
                  --cmake \${CMAKE_BINARY_DIR}/shape_symmetry.cmake COMMAND_ERROR_IS_FATAL ANY)
  include(\${CMAKE_BINARY_DIR}/shape_symmetry.cmake)`;

export interface MainOptions { env?: Readonly<Record<string, string | undefined>>; cwd?: string }

export async function main(argv: readonly string[], { env = process.env, cwd = process.cwd() }: MainOptions = {}): Promise<number> {
  if (argv[0] === '--selftest') return (await import('./shape-symmetry-selftest.mts')).selftest(SELF);
  const o = args(argv, env.CLAUDE_PROJECT_DIR ?? cwd);
  const [cmd, concept] = o.rest;
  try {
    if (cmd === 'run' && concept) return runConcept(o.dir, concept);
    if (cmd === 'gen' && (o.cmake || o.list)) return generate(o.dir, o);
  } catch (e) {
    console.error(`shape_symmetry: ${messageOf(e)}`);
    return 2;
  }
  console.error(USAGE);
  return 2;
}

// isMain compares real paths: the module's own URL is the real path, the command line may go through a symlink (/var is
// /private/var on macOS), and a tool that silently does nothing reads as green.
if (isMain(import.meta.url)) process.exit(await main(process.argv.slice(2)));
