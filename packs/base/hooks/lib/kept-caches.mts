// kept-caches: the folders no cleanup takes because something reads them back (KWB-598: a cache of slow oracle runs, hours to make
// again, went with a disk cleanup; it was untracked, old, and no file named it but as a path part or a pattern). Read by `clean`,
// `worktree prune-builds` and the delete guard. Kept in a checkout: a folder under build/ that a tracked test or tool names (by its
// path or a path under it, by its parent, by its name as a path part, or by a pattern), a path layout.json `guards.disk.keep`
// lists, and a folder holding committed evidence. A build tree itself is output, not a cache: caches inside one are still found.
//   cacheFinder(main, env)(checkout)     each kept path of one checkout, and why
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { slash } from './files.mts';
import { gitRun } from './git-run.mts';
import { readLayout, scratchFolder } from './layout.mts';
import { diskConfig } from './reuse-pool.mts';
import type { Env } from './types.d.mts';

export interface Kept { path: string; why: string; evidence?: boolean }

/** What tracked tests and tools say they read: paths under build/ (`*` for what is computed), and names or patterns of a folder. */
export interface Reads { paths: Map<string, string>; names: Map<string, string> }

/** Where a test, a tool or a build script lives; documents and the kit's own installed files are none of these. */
const READERS = ['**/test/**', '**/tests/**', '**/tools/**', '**/scripts/**', '**/bench/**', '**/CMakeLists.txt', '**/*.cmake',
  '**/test_*', '**/*_test.*', '**/*.test.*'].map((g) => `:(glob)${g}`);
const NOT_READERS = [':(exclude).claude', ':(exclude,glob)**/*.md'];
const TOO_LARGE = 1_000_000;
const INTERNAL = /^(CMakeFiles|_deps|Testing)$/;   // a build's own folders, never looked into for a name
const GENERIC = new Set(['tmp', 'out', 'build', 'test', 'tests', 'tools', 'src', 'data', 'lib', 'bin', 'obj', 'log', 'logs']);
const COMPUTED = /\$\{[^}\n]*\}|\$\w+|\{[^}\n]*\}|<[^>\n]*>|%\d*[ds]|\?/g;
const SEGMENT = String.raw`(?:[\w.@+*?-]|\$\{[^}\n"'\x60]*\}|\$\w+|\{[^}\n"'\x60/]*\}|<[\w -]*>|%\d*[ds])+`;
const QUOTED = String.raw`(["'\x60])[\w.@+*{}$-]+\2`;

const literals = (part: string): number => part.replace(/\*/g, '').length;
const git = (cwd: string, env: Env, args: readonly string[]) => gitRun([...args], { cwd, env, timeoutMs: 60_000 });

/** A path under build/ as far as it can be followed: it ends before a part that is computed whole, which would name everything. */
function followed(path: string): string {
  const parts: string[] = [];
  for (const raw of path.split('/').filter(Boolean)) {
    const part = raw.replace(COMPUTED, '*').replace(/\*+/g, '*').replace(/\.+$/, '');
    if (!part || (part.includes('*') && literals(part) < 3)) break;
    parts.push(part);
  }
  return parts.join('/');
}

/** Adds what one tracked file reads. */
export function readsIn(text: string, file: string, into: Reads): void {
  if (!/build/i.test(text)) return;
  // "build" / "runs" and join('build', 'runs') are the path build/runs
  const joined = text.replace(new RegExp(`(["'\\x60])build\\1(?:\\s*[,/+]\\s*${QUOTED})+`, 'g'),
    (m) => [...m.matchAll(/(["'`])([^"'`]*)\1/g)].map((q) => q[2] ?? '').join('/'));
  for (const m of joined.matchAll(new RegExp(`(?<![\\w.-])build((?:/${SEGMENT})+)`, 'g'))) {
    const path = followed(m[1] ?? '');
    if (path && !into.paths.has(path)) into.paths.set(path, file);
  }
  // a name after a quote or a folder variable ("runs-8", ${DIR}/runs-8, "runs-*", f"runs-{n}")
  for (const m of text.matchAll(new RegExp(`(?<=["'\\x60]|\\}/|\\$\\w+/)(${SEGMENT})(?=["'\\x60/\\s)])`, 'g'))) {
    const name = (m[1] ?? '').replace(COMPUTED, '*').replace(/\*+/g, '*');
    const named = name.includes('*') ? /^[\w.@+-]{3,}/.test(name) && /^[^*]*[-_]/.test(name) : name.length >= 3 && !GENERIC.has(name);
    if (named && !into.names.has(name)) into.names.set(name, file);
  }
}

function readsOf(checkout: string, env: Env): Reads {
  const found: Reads = { paths: new Map(), names: new Map() };
  const files = git(checkout, env, ['grep', '-I', '-i', '-l', '-z', '-e', 'build', '--', ...READERS, ...NOT_READERS]).stdout;
  for (const file of files.split('\0').filter(Boolean)) {
    const at = join(checkout, file);
    try { if (lstatSync(at).size <= TOO_LARGE) readsIn(readFileSync(at, 'utf8'), file, found); } catch { /* gone from the tree */ }
  }
  return found;
}

const like = (pattern: string): RegExp => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`);
const isFolder = (path: string): boolean => { try { return lstatSync(path).isDirectory(); } catch { return false; } };
const folderNames = (dir: string): string[] => {
  try { return readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch { return []; }
};

/** The paths that exist under `root` for a path with `*` in its parts. */
function expand(root: string, path: string): string[] {
  let found = [root];
  for (const part of path.split('/').filter(Boolean)) {
    found = found.flatMap((dir) => {
      if (!part.includes('*')) return existsSync(join(dir, part)) ? [join(dir, part)] : [];
      try { return readdirSync(dir).filter((n) => like(part).test(n)).map((n) => join(dir, n)); } catch { return []; }
    });
  }
  return found;
}

/** A folder a build makes: the next build makes it again, so it is no test's input. */
const isOutput = (dir: string): boolean => INTERNAL.test(basename(dir)) || basename(dir).endsWith('_artefacts') ||
  ['CMakeCache.txt', 'build.ninja', 'Makefile', 'cmake_install.cmake'].some((f) => existsSync(join(dir, f)));

function readFolders(checkout: string, reads: readonly Reads[]): Kept[] {
  const build = join(checkout, 'build');
  if (!isFolder(build)) return [];
  const found: Kept[] = [];
  const keep = (path: string, file: string): void => {
    const rel = slash(relative(build, path));
    if (rel && rel !== 'evidence' && !rel.startsWith('evidence/') && !isOutput(path)) found.push({ path, why: `read by ${file}` });
  };
  // the deepest folder of a named path that is there: the file it names may not be made yet
  for (const [path, file] of reads.flatMap((r) => [...r.paths])) {
    const parts = path.split('/');
    for (let n = parts.length; n > 0; n -= 1) {
      const there = expand(build, parts.slice(0, n).join('/')).filter(isFolder);
      if (there.length) { for (const dir of there) keep(dir, file); break; }
    }
  }
  // a name or a pattern: of a folder in build/, or one level into a build tree there
  const top = folderNames(build).map((n) => join(build, n));
  const trees = top.filter((dir) => isOutput(dir) && !INTERNAL.test(basename(dir)));
  const candidates = [...top, ...trees.flatMap((dir) => folderNames(dir).map((n) => join(dir, n)))];
  for (const [name, file] of reads.flatMap((r) => [...r.names])) {
    const match = like(name);
    for (const dir of candidates.filter((c) => match.test(basename(c)))) keep(dir, file);
  }
  return found;
}

/** What layout.json lists: paths from a checkout's root, `*` allowed; one that leaves the checkout is not taken. */
function listed(main: string, checkout: string): Kept[] {
  const entries = [...diskConfig(main).keep, ...(checkout === main ? [] : diskConfig(checkout).keep)];
  return entries.map((e) => e.replace(/^\.\/|\/+$/g, '')).filter((e) => e && !e.startsWith('/') && !e.split('/').includes('..'))
    .flatMap((e) => expand(checkout, e)).map((path) => ({ path, why: 'named by layout.json guards.disk.keep' }));
}

/** The folders holding a committed file under an evidence folder: what lies beside a committed proof is its run's. */
function evidenceFolders(checkout: string, env: Env): Kept[] {
  const tracked = git(checkout, env, ['ls-files', '-z', '--', 'out', 'build', scratchFolder(readLayout(checkout))]);
  if (!tracked.ok) throw new Error(`git ls-files failed in ${checkout}: its committed evidence is not known, so nothing is cleared`);
  const dirs = tracked.stdout.split('\0').map((p) => p.slice(0, Math.max(p.lastIndexOf('/'), 0))).filter((d) => /(^|\/)[^/]*evidence/i.test(d));
  return [...new Set(dirs)].filter((d) => d !== 'build/evidence' && !d.startsWith('build/evidence/'))
    .map((d) => ({ path: join(checkout, d), why: 'holds committed evidence', evidence: true }));
}

const within = (child: string, parent: string): boolean => child === parent || child.startsWith(`${parent}/`);

/** Finds each checkout's kept paths, reading the tracked tests and tools of `main` and of that checkout once. */
export function cacheFinder(main: string, env: Env): (checkout: string) => Kept[] {
  const seen = new Map<string, Reads>();
  const reads = (at: string): Reads => {
    const known = seen.get(at) ?? readsOf(at, env);
    seen.set(at, known);
    return known;
  };
  return (checkout) => {
    const sources = [...new Set([main, checkout])].map(reads);
    const all = [...listed(main, checkout), ...readFolders(checkout, sources), ...evidenceFolders(checkout, env)];
    const outer: Kept[] = [];
    for (const k of all.sort((a, b) => a.path.length - b.path.length)) if (!outer.some((o) => within(k.path, o.path))) outer.push(k);
    return outer.sort((a, b) => a.path.localeCompare(b.path));
  };
}
