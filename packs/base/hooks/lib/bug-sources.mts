// bug-sources: where the bug index reads from and how it is kept (KWB-448, KWB-449): the bug logs of this project, of the other
// projects under the same parent folder, and the kit's own KWB log; one cache file per machine, each log re-read only when its
// size or time moved; the kit's hooks, rules, skills and checks by name, and the commit each KWB row was closed in. No network.
//   readCache(env) / writeCache(cache, env)     the cache file (CLAUDE_PACKS_CACHE, else XDG_CACHE_HOME or ~/.cache, /claude-packs/bug-index.json)
//   refresh(roots, root, env) -> { cache, changed }   the cache brought up to date with the logs on disk
//   kitDirOf(root, env) -> the kit checkout's folder, or null
import { existsSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { FORMAT, parseLog } from './bug-parse.mts';
import type { BugEntry } from './bug-parse.mts';
import { ensureDir, readText, put } from './files.mts';
import { gitOut, gitRun } from './git-run.mts';
import { parseJson, readJson, toJson } from './json.mts';
import { linkedKit } from './kit-fresh-linked.mts';
import { KIT } from './kit-version.mts';

type Env = Readonly<Record<string, string | undefined>>;
const LOGS: readonly [string, BugEntry['kind']][] = [['bugs.md', 'bug'], ['workflow-bugs.md', 'workflow']];

/** The kit's own names and the commit its KWB rows were closed in, read from the kit checkout at `head`. */
export interface KitInfo { dir: string; head: string; ids: string[]; commits: Record<string, string> }
export interface LogCache { stamp: string; project: string; entries: BugEntry[] }
export interface BugCache { v: number; files: Record<string, LogCache>; kit: KitInfo | null; skipped: string[] }

export const cachePath = (env: Env): string => join(env.CLAUDE_PACKS_CACHE ?? join(env.XDG_CACHE_HOME ?? join(env.HOME ?? homedir(), '.cache'), 'claude-packs'), 'bug-index.json');

export function readCache(env: Env): BugCache {
  const c = readJson<BugCache>(cachePath(env));
  return c && c.v === FORMAT && typeof c.files === 'object' ? c : { v: FORMAT, files: {}, kit: null, skipped: [] };
}
export const writeCache = (cache: BugCache, env: Env): void => { ensureDir(dirname(cachePath(env))); put(cachePath(env), toJson(cache)); };

/** The kit checkout this project runs the kit from: CLAUDE_PACKS_KIT, the project's linked checkout, or the project itself when it is the kit. */
export function kitDirOf(root: string, env: Env): string | null {
  const named = env.CLAUDE_PACKS_KIT;
  if (named && existsSync(join(named, 'packs'))) return named;
  if (parseJson<{ name?: string }>(readText(join(root, 'package.json')))?.name === KIT && existsSync(join(root, 'packs'))) return root;
  return linkedKit(root);
}

const stampOf = (file: string): string => { const s = statSync(file); return `${s.size}:${Math.floor(s.mtimeMs)}`; };
const real = (p: string): string => { try { return realpathSync(p); } catch { return p; } };

/** Every bug log of the projects directly under each root, then the project's own and the kit's; a worktree is a copy and is left out. */
export function logsOf(roots: readonly string[], root: string, kitDir: string | null): { file: string; project: string }[] {
  const seen = new Map<string, string>();
  const add = (dir: string, as = basename(real(dir))): void => { for (const [name] of LOGS) { const f = join(dir, name); if (existsSync(f)) seen.set(real(f), as); } };
  for (const r of roots) { try { for (const d of readdirSync(r).filter((n) => !n.startsWith('.')).sort()) add(join(r, d)); } catch { /* a root that is not there */ } }
  add(root);
  if (kitDir) add(kitDir, 'claude-packs');
  return [...seen].map(([file, project]) => ({ file, project })).sort((a, b) => (a.file < b.file ? -1 : 1));
}

const unique = (xs: string[]): string[] => [...new Set(xs)].sort();
const names = (dir: string, ext: string): string[] => { try { return readdirSync(dir).filter((n) => n.endsWith(ext)).map((n) => n.slice(0, -ext.length)); } catch { return []; } };

/** The kit's hook, rule, skill, check and tool names, and the commit each KWB row got its `[closed` in (one git pass). */
export function kitInfoOf(dir: string, env: Env): KitInfo {
  const head = gitOut(['rev-parse', 'HEAD'], { cwd: dir, env }) ?? 'unknown';
  const ids: string[] = [];
  let packs: string[] = [];
  try { packs = readdirSync(join(dir, 'packs')); } catch { /* no packs folder */ }
  for (const p of packs) {
    const base = join(dir, 'packs', p);
    ids.push(...names(join(base, 'hooks'), '.mts'), ...names(join(base, 'rules'), '.md'), ...names(join(base, 'checks'), '.json'), ...names(join(base, 'tools'), '.mts'));
    try { ids.push(...readdirSync(join(base, 'skills'))); } catch { /* no skills */ }
  }
  const commits: Record<string, string> = {};
  const log = gitRun(['log', '--reverse', '--format=%x01%H', '-p', '-U0', '--', 'workflow-bugs.md'], { cwd: dir, env });
  let sha = '';
  for (const line of log.ok ? log.stdout.split('\n') : []) {
    if (line.startsWith('\x01')) { sha = line.slice(1, 9); continue; }
    const m = /^\+\|\s*(KWB-\d+)\s*\|.*\[closed/.exec(line);
    if (m && m[1] && !(m[1] in commits)) commits[m[1]] = sha;
  }
  return { dir, head, ids: unique(ids.filter((i) => i.length >= 4 && !i.startsWith('.'))), commits };
}

/** The cache brought up to date: a log read again only when its stamp moved, the kit's names again only when its HEAD or KWB log did. */
export function refresh(roots: readonly string[], root: string, env: Env): { cache: BugCache; changed: string[] } {
  const cache = readCache(env);
  const dir = kitDirOf(root, env);
  const logs = logsOf(roots, root, dir);
  const changed: string[] = [];
  const files: Record<string, LogCache> = {};
  const skipped: string[] = [];
  for (const { file, project } of logs) {
    const stamp = stampOf(file);
    const had = cache.files[file];
    if (had && had.stamp === stamp && had.project === project) { files[file] = had; continue; }
    const text = readText(file) ?? '';
    const kind = basename(file) === 'bugs.md' ? 'bug' : 'workflow';
    files[file] = { stamp, project, entries: parseLog(text, project, file, kind) };
    changed.push(file);
  }
  for (const f of Object.keys(files)) if (!files[f]?.entries.length) skipped.push(f);
  let kit = cache.kit;
  if (dir) {
    const headNow = gitOut(['rev-parse', 'HEAD'], { cwd: dir, env }) ?? 'unknown';
    if (!kit || kit.dir !== dir || kit.head !== headNow) kit = kitInfoOf(dir, env);
  } else kit = null;
  const next: BugCache = { v: FORMAT, files, kit, skipped: skipped.sort() };
  if (changed.length || toJson(kit) !== toJson(cache.kit) || Object.keys(cache.files).length !== Object.keys(files).length) writeCache(next, env);
  return { cache: next, changed };
}
