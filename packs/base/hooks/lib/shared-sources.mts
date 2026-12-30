// shared-sources: one machine-wide copy of each fetched framework, keyed by its name and version, so no worktree fetches it again
// (KWB-585). Passed to CMake as FETCHCONTENT_SOURCE_DIR_<NAME>, which changes no project file. Used by the cmake-shared tool
// (packs/cpp) and said by compile-cache at a configure that leaves it out.
//   declaredSources(root)        each FetchContent_Declare of the project's CMake files, shareable or why not
//   sharedDir(decl, env)         CLAUDE_PACKS_SOURCES_DIR, or ~/.cache/claude-packs/sources, then <Name>-<tag>
//   fetchShared(decl, env)       clones it there once; its folder
//   missingFlags(command, root)  the shareable declarations a configure command names no source folder for
//   readStats(log), report(m)    what a build took from the compiler cache and what it compiled, against the files changed
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { readText } from './files.mts';
import { gitRun } from './git-run.mts';
import type { Env } from './types.d.mts';

export interface Declared { name: string; repo: string; tag: string; why: string | null }

const DECLARE = /FetchContent_Declare\s*\(\s*([\w.-]+)([^)]*)\)/gi;
// A release tag or a whole commit: a branch name moves, and one shared copy of it would go stale
const PINNED = /^(?:v?\d+(?:[.\-_]\w+)*|[0-9a-f]{40}|[\w.-]*[-_/]v?\d+\.\d+[\w.-]*)$/i;

function declaration(name: string, body: string): Declared {
  const word = (key: string): string => new RegExp(`\\b${key}\\s+"?([^\\s")]+)`).exec(body)?.[1] ?? '';
  const repo = word('GIT_REPOSITORY');
  const tag = word('GIT_TAG');
  const why = !repo || repo.includes('${') ? 'not a git repository written out in full'
    : !PINNED.test(tag) ? `GIT_TAG "${tag}" is not a release tag or a commit`
      : /\b(PATCH_COMMAND|UPDATE_COMMAND)\b/.test(body) ? 'it changes what it fetches (a command of its own after the fetch), which a shared folder would skip' : null;
  return { name, repo, tag, why };
}

export function declaredSources(root: string): Declared[] {
  const files = [join(root, 'CMakeLists.txt')];
  try { files.push(...readdirSync(join(root, 'cmake')).filter((f) => f.endsWith('.cmake')).map((f) => join(root, 'cmake', f))); } catch { /* no cmake/ folder */ }
  return files.flatMap((file) => [...(readText(file) ?? '').replace(/#.*$/gm, '').matchAll(DECLARE)].map((m) => declaration(m[1] ?? '', m[2] ?? '')));
}

export const sharedDir = (decl: Declared, env: Env): string =>
  join(env['CLAUDE_PACKS_SOURCES_DIR'] || join(env['HOME'] || homedir(), '.cache', 'claude-packs', 'sources'), `${decl.name}-${decl.tag.replace(/[^\w.-]/g, '_')}`);

export const flagFor = (decl: Declared, env: Env): string => `-DFETCHCONTENT_SOURCE_DIR_${decl.name.toUpperCase()}=${sharedDir(decl, env)}`;

/** Clones into a folder of its own and renames it into place, so a half clone is never read and two runs cannot mix. */
export function fetchShared(decl: Declared, env: Env): string {
  const dir = sharedDir(decl, env);
  if (existsSync(dir)) return dir;
  mkdirSync(dirname(dir), { recursive: true });
  const part = `${dir}.part-${process.pid}`;
  const git = (args: string[], cwd: string) => gitRun(args, { cwd, env, timeoutMs: 600_000 });
  const commit = /^[0-9a-f]{40}$/i.test(decl.tag);
  try {
    let done = git(commit ? ['clone', '-q', decl.repo, part] : ['clone', '-q', '--depth', '1', '--branch', decl.tag, decl.repo, part], dirname(dir));
    if (done.ok && commit) done = git(['checkout', '-q', decl.tag], part);
    if (!done.ok) throw new Error(`could not fetch ${decl.name} ${decl.tag}: ${done.stderr.trim()}`);
    if (!existsSync(dir)) renameSync(part, dir);
  } finally {
    rmSync(part, { recursive: true, force: true });
  }
  return dir;
}

/** The shareable declarations `command` (a CMake configure) passes no FETCHCONTENT_SOURCE_DIR_ for. */
export const missingFlags = (command: string, root: string): Declared[] =>
  declaredSources(root).filter((d) => d.why === null && !command.includes(`FETCHCONTENT_SOURCE_DIR_${d.name.toUpperCase()}`));

export interface Measure { cached: number; compiled: number; changed: number }

/** ccache's stats log, one result's name a line: hits and the compiles that ran. */
export function readStats(log: string): { cached: number; compiled: number } {
  const lines = log.split('\n');
  return { cached: lines.filter((l) => l === 'direct_cache_hit' || l === 'preprocessed_cache_hit').length, compiled: lines.filter((l) => l === 'cache_miss').length };
}

/** A build that compiled far more than its change touches is a missing reuse; the margin covers a header's readers. */
export const tooMany = ({ compiled, changed }: Measure): boolean => compiled > changed * 4 + 20;

export function report(m: Measure): string {
  const said = `compiles: ${m.cached} from the cache, ${m.compiled} run; the branch changed ${m.changed} file(s)`;
  return tooMany(m) ? `${said}\nWARNING: this build compiled far more than its change touches: a missing reuse (another cache, other flags or paths, or a first build of the framework), not a slow machine.` : said;
}
