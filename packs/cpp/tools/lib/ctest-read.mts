// What a CMake and Ninja build says about its tests: each test's command from CTestTestfile.cmake, each program's sources from
// `ninja -t inputs`, their headers from `ninja -t deps`, and for a source not compiled yet its own #includes, followed.
import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, readSync, readdirSync, realpathSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, resolve, sep } from 'node:path';
import { StringDecoder } from 'node:string_decoder';

/** The build cannot be measured: the message is what to tell the person. */
export class Unmeasured extends Error {}

export function run(program: string, args: readonly string[], cwd: string): string {
  const done = spawnSync(program, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 29 });
  if (done.status !== 0) throw new Unmeasured(`${program} ${args.join(' ')}: ${(done.stderr || done.error?.message || done.stdout).trim()}`);
  return done.stdout;
}

const real = new Map<string, string>();
/** One spelling for a path, links resolved; a path that is not there keeps its own, normalized. */
export function canonical(path: string): string {
  let found = real.get(path);
  if (found === undefined) {
    const whole = resolve(path);
    found = existsSync(whole) ? realpathSync(whole) : whole;
    real.set(path, found);
  }
  return found;
}

export const within = (path: string, folder: string): boolean => path.startsWith(folder + sep);

/** A test: its command, and the programs CMake says it needs built. */
export interface CTest { command: string[]; builds: string[] }

// A CMake argument: bracketed ([==[x]==]), quoted, or bare.
const ARGUMENT = /\[(=*)\[([\s\S]*?)\]\1\]|"((?:[^"\\]|\\.)*)"|([^\s"()]+)/g;
const argumentsOf = (line: string): string[] => [...line.slice(line.indexOf('(') + 1, line.lastIndexOf(')')).matchAll(ARGUMENT)]
  .map((m) => m[2] ?? m[3]?.replace(/\\(.)/g, '$1') ?? m[4] ?? '');

/** Every test of the build, read from its CTestTestfile.cmake files, so a test whose program is not built still has its command. */
export function testsOf(build: string): Map<string, CTest> {
  const tests = new Map<string, CTest>();
  const files = readdirSync(build, { recursive: true, encoding: 'utf8' }).filter((f) => /(?:^|[/\\])CTestTestfile\.cmake$/.test(f));
  for (const file of files) {
    for (const line of readFileSync(join(build, file), 'utf8').split('\n').map((l) => l.trim())) {
      if (line.startsWith('add_test(')) {
        const [name, ...command] = argumentsOf(line);
        if (name !== undefined) tests.set(name, { command, builds: [] });
      } else if (line.startsWith('set_tests_properties(')) {
        const words = argumentsOf(line);
        const test = tests.get(words[0] ?? '');
        const at = words.indexOf('_CMAKE_TEST_BUILD_DEPENDS');
        if (test && at >= 0) test.builds.push(...(words[at + 1] ?? '').split(';').filter(Boolean));
      }
    }
  }
  return tests;
}

const CHUNK = 1 << 20;

/** A program's output a line at a time, through a file: a large tree's `ninja -t deps` is longer than the longest string
 *  Node holds (ERR_STRING_TOO_LONG, KWB-638), so it is never one string. */
export function eachLine(program: string, args: readonly string[], cwd: string, take: (line: string) => void): void {
  const folder = mkdtempSync(join(tmpdir(), 'ctest-reach-'));
  try {
    const out = join(folder, 'out');
    const to = openSync(out, 'w');
    const done = spawnSync(program, args, { cwd, stdio: ['ignore', to, 'pipe'], encoding: 'utf8' });
    closeSync(to);
    if (done.status !== 0) throw new Unmeasured(`${program} ${args.join(' ')}: ${(done.stderr || done.error?.message || `exit ${done.status}`).trim()}`);
    const from = openSync(out, 'r');
    const chunk = Buffer.alloc(CHUNK);
    const decoder = new StringDecoder('utf8');
    let rest = '';
    for (let n = readSync(from, chunk); n > 0; n = readSync(from, chunk)) {
      const lines = (rest + decoder.write(chunk.subarray(0, n))).split('\n');
      rest = lines.pop() ?? '';
      for (const line of lines) take(line);
    }
    if (rest !== '') take(rest);
    closeSync(from);
  } finally { rmSync(folder, { recursive: true, force: true }); }
}

/** Each compiled source's headers, from ninja's dependency log: a record's first dependency is its source. */
function loggedHeaders(build: string): Map<string, Set<string>> {
  const bySource = new Map<string, Set<string>>();
  let current: Set<string> | null = null;
  eachLine('ninja', ['-t', 'deps'], build, (line) => {
    if (!line.startsWith(' ')) current = null;
    else if (line.trim() !== '') {
      const path = canonical(resolve(build, line.trim()));
      if (current) current.add(path);
      else {
        current = bySource.get(path) ?? new Set<string>();
        bySource.set(path, current);
      }
    }
  });
  return bySource;
}

const INCLUDE_FLAG = /(?:^|\s)(?:-I|-isystem|-iquote|\/I)\s*(?:"([^"]+)"|(\S+))/g;

/** The include roots of each source, from compile_commands.json when the build wrote one. */
function includeRoots(build: string): Map<string, string[]> {
  const file = join(build, 'compile_commands.json');
  if (!existsSync(file)) return new Map();
  const entries = JSON.parse(readFileSync(file, 'utf8')) as { directory: string; file: string; command?: string; arguments?: string[] }[];
  return new Map(entries.map((e) => [canonical(resolve(e.directory, e.file)),
    [...(e.command ?? e.arguments?.join(' ') ?? '').matchAll(INCLUDE_FLAG)].map((m) => resolve(e.directory, m[1] ?? m[2] ?? ''))]));
}

const INCLUDE = /^[ \t]*#[ \t]*include[ \t]*["<]([^">\n]+)[">]/gm;
// A ninja input or an include may name a folder or a file that is not there: neither has text to follow.
const isFile = (path: string): boolean => statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
const read = (path: string): string => (isFile(path) ? readFileSync(path, 'utf8') : '');

/** Every file `start` leads to, followed to the end: `named` says which files one file's text names. */
function follow(start: string, named: (path: string) => string[]): Set<string> {
  const seen = new Set([start]);
  for (const path of seen) for (const next of named(path)) seen.add(next);
  seen.delete(start);
  return seen;
}

/** The first of these folders that holds the file, as its canonical path, or nothing. */
const found = (file: string, folders: readonly string[]): string[] =>
  folders.map((f) => join(f, file)).filter(isFile).slice(0, 1).map(canonical);

/** The files the build makes, by canonical path, each with ninja's own name for it: what `ninja -t inputs` is asked about. A
 *  target may lie outside the build folder (a source file CMake re-reads), so the name is never cut from the path (KWB-698). */
export function builtFiles(build: string): Map<string, string> {
  const made = new Map<string, string>();
  eachLine('ninja', ['-t', 'targets', 'all'], build, (line) => {
    const name = line.slice(0, line.lastIndexOf(': '));
    if (line) made.set(canonical(resolve(build, name)), name);
  });
  return made;
}

/** Reads every file a built program is made of: its sources and their headers. */
export function programReader(build: string, root: string, made: ReadonlyMap<string, string>): (program: string) => Set<string> {
  const logged = loggedHeaders(build);
  const roots = includeRoots(build);
  const cache = new Map<string, Set<string>>();
  // Only the repo's own headers are followed: nothing outside it can be a changed file.
  const includes = (source: string): Set<string> => follow(source, (path) => [...read(path).matchAll(INCLUDE)]
    .flatMap((m) => found(m[1] ?? '', [dirname(path), ...(roots.get(source) ?? [])]))
    .filter((p) => within(p, root)));
  return (program) => {
    let files = cache.get(program);
    if (files) return files;
    files = new Set<string>();
    for (const item of run('ninja', ['-t', 'inputs', made.get(program) ?? program], build).split('\n').filter(Boolean)) {
      const path = canonical(isAbsolute(item) ? item : resolve(build, item));
      files.add(path);
      for (const header of logged.get(path) ?? includes(path)) files.add(header);
    }
    cache.set(program, files);
    return files;
  };
}

const IMPORT = /^[ \t]*(?:from[ \t]+([\w.]+)[ \t]+import|import[ \t]+([\w.]+(?:[ \t]*,[ \t]*[\w.]+)*))/gm;

/** The repo's modules a Python script imports, followed: looked for beside the script, at the root, in tests/ and in tools/. */
export function pythonImports(script: string, root: string): Set<string> {
  return follow(script, (path) => [...read(path).matchAll(IMPORT)]
    .flatMap((m) => (m[1] ?? m[2] ?? '').split(','))
    .flatMap((name) => found(`${name.trim().replace(/\./g, '/')}.py`, [dirname(path), root, join(root, 'tests'), join(root, 'tools')])));
}
