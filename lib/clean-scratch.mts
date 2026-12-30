// The scratch output `clean` may take (KWB-590): a file older than `guards.disk.scratchDays` that no tracked file of any checkout
// names, that git does not track, that no process names and that no kept cache (KWB-598) holds or lies in. A build folder inside the
// scratch is one unit: all of it or none, so a build is never left half there.
import { existsSync, lstatSync, readdirSync, rmSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { slash } from '../packs/base/hooks/lib/files.mts';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';
import type { Running } from '../packs/base/hooks/lib/idle-worktree.mts';

/** A file, or a build folder taken whole: its size on disk and when anything in it last changed. */
export interface Unit { path: string; bytes: number; changed: number }

const git = (cwd: string, args: readonly string[], input?: string) => gitRun([...args], { cwd, env: process.env, timeoutMs: 120_000, ...(input === undefined ? {} : { input }) });
const isBuild = (dir: string): boolean => existsSync(join(dir, 'CMakeCache.txt')) || existsSync(join(dir, 'build.ninja'));

function weigh(path: string): Unit {
  const at = lstatSync(path);
  const own = { path, bytes: at.blocks * 512, changed: at.isDirectory() ? 0 : Math.max(at.mtimeMs, at.ctimeMs) };
  if (!at.isDirectory()) return own;
  return readdirSync(path).map((name) => weigh(join(path, name)))
    .reduce((sum, u) => ({ path, bytes: sum.bytes + u.bytes, changed: Math.max(sum.changed, u.changed) }), own);
}

/** Every unit under `dir`: links are units of their own, never followed; a checkout nested there is left alone. */
export function scratchUnits(dir: string): Unit[] {
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return []; }
  return entries.flatMap((e) => {
    const path = join(dir, e.name);
    if (!e.isDirectory()) return [weigh(path)];
    if (existsSync(join(path, '.git'))) return [];
    return isBuild(path) ? [weigh(path)] : scratchUnits(path);
  });
}

const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** What the tracked files of `checkouts` say of the scratch: paths under it, and which of `names` they mention. */
export function namedIn(checkouts: readonly string[], scratch: string, names: readonly string[]): { paths: Set<string>; names: Set<string> } {
  const paths = new Set<string>();
  const found = new Set<string>();
  const under = new RegExp(`${literal(scratch)}/([\\w.@+-]+(?:/[\\w.@+-]+)*)`, 'g');
  const wanted = [...new Set(names)].filter((n) => !n.includes('\n'));
  for (const at of checkouts) {
    for (const m of git(at, ['grep', '-I', '-h', '-F', '-e', `${scratch}/`]).stdout.matchAll(under)) paths.add((m[1] ?? '').replace(/\.+$/, ''));
    if (!wanted.length) continue;
    const lines = git(at, ['grep', '-I', '-h', '-F', '-f', '-'], `${wanted.join('\n')}\n`).stdout;
    // as a whole name: `a.bin` is not named by `data.bin`
    for (const name of wanted) if (new RegExp(`(?<![\\w.-])${literal(name)}(?![\\w-])`).test(lines)) found.add(name);
  }
  return { paths, names: found };
}

export interface ScratchRule { days: number; now: number; processes: Running; checkouts: readonly string[]; kept?: readonly string[] }

/** The units of one checkout's scratch folder that may go: old, untracked, unnamed and in no process's hands. */
export function oldScratch(checkout: string, scratch: string, rule: ScratchRule): Unit[] {
  const root = join(checkout, scratch);
  const old = scratchUnits(root).filter((u) => rule.now - u.changed > rule.days * 86_400_000);
  if (!old.length) return [];
  const tracked = git(checkout, ['ls-files', '-z', '--', scratch]);
  if (!tracked.ok) return [];   // git cannot say what is tracked: nothing goes
  const kept = tracked.stdout.split('\0').filter(Boolean).map((p) => join(checkout, p));
  const named = namedIn(rule.checkouts, scratch, old.map((u) => basename(u.path)));
  const held = (path: string): boolean => rule.processes.rows.some((r) => r.cmd.includes(path)) || [...rule.processes.cwds.values()].some((d) => d === path || d.startsWith(`${path}/`));
  const cached = (path: string): boolean => (rule.kept ?? []).some((k) => path === k || path.startsWith(`${k}/`) || k.startsWith(`${path}/`));
  return old.filter((u) => {
    if (cached(u.path)) return false;
    const rel = slash(relative(root, u.path));
    return !kept.some((k) => k === u.path || k.startsWith(`${u.path}/`)) && !named.names.has(basename(u.path)) && !held(u.path) &&
      ![...named.paths].some((p) => rel === p || rel.startsWith(`${p}/`) || p.startsWith(`${rel}/`));
  });
}

export function removeScratch(units: readonly Unit[]): number {
  for (const u of units) rmSync(u.path, { recursive: true, force: true });
  return units.reduce((sum, u) => sum + u.bytes, 0);
}
