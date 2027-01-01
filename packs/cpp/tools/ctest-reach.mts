// The tests a change reaches in a CMake and Ninja project: the C++ form of `test-changed` (KWB-567), read from the build itself.
//   node .claude/tools/ctest-reach.mjs <build dir> <base ref>              the reached tests' names, one a line
//   node .claude/tools/ctest-reach.mjs <build dir> <base ref> --batch 30   them as `ctest -R` patterns of at most 30 names each
//   node .claude/tools/ctest-reach.mjs <build dir> <base ref> --why <test> the changed files that reach one test
// A test is reached when a file it is made of differs from where the branch left the base, committed or not: a source or header of
// a program it runs, a file its command names, or a repo module such a Python script imports.
// What it cannot see, so a green gate is not read as more than it is: a file a test opens that its command does not name, a change
// to how a test is declared or built (a changed CMake file that no test is made of is named on stderr), and a build that is not
// ninja's. Exit 0: measured (no names is a real answer). Exit 2: it cannot be measured, or the command was used wrongly.
import { existsSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { isMain } from '../hooks/lib/hook-log.mts';
import { Unmeasured, builtFiles, canonical, programReader, pythonImports, run, testsOf, within } from './lib/ctest-read.mts';

const USAGE = 'usage: ctest-reach <build dir> <base ref> [--batch <n> | --why <test>]';

/** The files that differ from the merge base, deleted and untracked ones too; the build's own output is never a change. */
function changedFiles(root: string, build: string, base: string): Set<string> {
  const from = run('git', ['merge-base', base, 'HEAD'], root).trim();
  const list = (args: string[]): string[] => run('git', args, root).split('\0').filter(Boolean);
  return new Set([...list(['diff', '--name-only', '--no-renames', '-z', from]), ...list(['ls-files', '--others', '--exclude-standard', '-z'])]
    .map((p) => canonical(join(root, p))).filter((p) => !within(p, build)));
}

/** Each reached test with the changed files that reach it; `all` is every test, `unreached` every changed file that reaches none. */
export interface Reach { tests: Map<string, string[]>; all: string[]; unreached: string[] }

export function reach(buildDir: string, base: string, from: string): Reach {
  const root = canonical(run('git', ['rev-parse', '--show-toplevel'], from).trim());
  const build = canonical(resolve(from, buildDir));
  if (!existsSync(join(build, 'build.ninja'))) throw new Unmeasured(`no build.ninja in ${build}: configure it with -G Ninja first`);
  const tests = testsOf(build);
  if (tests.size === 0) throw new Unmeasured(`no tests in ${build}: no CTestTestfile.cmake holds an add_test`);
  const changed = changedFiles(root, build, base);
  const built = builtFiles(build);
  const program = programReader(build, root, built);
  const used = new Set<string>();
  const reached = new Map<string, string[]>();
  for (const [name, { command, builds }] of [...tests].sort(([a], [b]) => (a < b ? -1 : 1))) {
    // A word of the command may name its path after an `=` (--table=/abs/file).
    const named = command.map((word) => word.slice(word.indexOf('=/') + 1)).filter((word) => isAbsolute(word)).map(canonical);
    // Any file the build makes that the test runs or is handed: its first word, an argument, a CMake build dependency.
    const programs = new Set([...named, ...builds.map(canonical)].filter((p) => built.has(p)));
    const madeOf = new Set(named);
    for (const script of named.filter((p) => p.endsWith('.py'))) for (const module of pythonImports(script, root)) madeOf.add(module);
    for (const made of programs) for (const file of program(made)) madeOf.add(file);
    const hit = [...changed].filter((file) => madeOf.has(file));
    for (const file of hit) used.add(file);
    if (hit.length > 0) reached.set(name, hit.map((file) => relative(root, file)).sort());
  }
  return { tests: reached, all: [...tests.keys()], unreached: [...changed].filter((f) => !used.has(f)).map((f) => relative(root, f)) };
}

/** Names as anchored `ctest -R` patterns, at most `size` names in each. */
export function batches(names: readonly string[], size: number): string[] {
  const literal = (name: string): string => name.replace(/[.*+?^$()[\]|\\]/g, '\\$&');
  return Array.from({ length: Math.ceil(names.length / size) }, (_, i) => `^(${names.slice(i * size, (i + 1) * size).map(literal).join('|')})$`);
}

const BUILD_FILE = /(?:^|\/)CMakeLists\.txt$|\.cmake$|(?:^|\/)CMakePresets\.json$/;

/** What each option prints from the measured reach, and which values it takes. */
const OPTIONS: Readonly<Record<string, { takes: RegExp; print: (found: Reach, value: string) => string[] }>> = {
  '': { takes: /^$/, print: (found) => [...found.tests.keys()] },
  '--batch': { takes: /^[1-9]\d*$/, print: (found, value) => batches([...found.tests.keys()], Number(value)) },
  '--why': {
    takes: /./,
    print: (found, value) => {
      if (!found.all.includes(value)) throw new Unmeasured(`no test named ${value}`);
      return found.tests.get(value) ?? [];
    },
  },
};

export function main(argv: readonly string[], cwd: string): number {
  const [build, base, name = '', value = '', ...rest] = argv;
  const option = Object.hasOwn(OPTIONS, name) ? OPTIONS[name] : undefined;
  if (!build || !base || !option?.takes.test(value) || rest.length > 0) { console.error(USAGE); return 2; }
  try {
    const found = reach(build, base, cwd);
    for (const line of option.print(found, value)) console.log(line);
    console.error(`${found.tests.size} of ${found.all.length} tests reached`);
    const unmeasured = found.unreached.filter((f) => BUILD_FILE.test(f));
    if (unmeasured.length > 0) console.error(`changed build files, their effect on the tests not measured: ${unmeasured.join(', ')}`);
    return 0;
  } catch (error: unknown) {
    if (!(error instanceof Unmeasured)) throw error;
    console.error(`ctest-reach: ${error.message}`);
    return 2;
  }
}

if (isMain(import.meta.url)) process.exit(main(process.argv.slice(2), process.cwd()));
