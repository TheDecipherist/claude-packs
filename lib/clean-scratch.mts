// The scratch output `clean` may take (KWB-590): a file older than `guards.disk.scratchDays` that no tracked file of any checkout
// names, that git does not track, that no process names and that no kept cache (KWB-598) holds or lies in. A build folder inside the
// scratch is one unit: all of it or none, so a build is never left half there.
import { reaches, recordingsOf } from '../packs/base/hooks/lib/recordings.mts';
import { existsSync, lstatSync, readdirSync, rmSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { slash } from '../packs/base/hooks/lib/files.mts';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';
import { trackedTexts } from './tracked-text.mts';
import type { Running } from '../packs/base/hooks/lib/idle-worktree.mts';

/** A file, or a build folder taken whole: its size on disk and when anything in it last changed. */
export interface Unit { path: string; bytes: number; changed: number }

const git = (cwd: string, args: readonly string[]) => gitRun([...args], { cwd, env: process.env, timeoutMs: 120_000 });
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
const PLAIN_NAME = /^[\w.-]+$/;
const TOKEN = /[\w.-]+/g;

/** What the tracked files say of the scratch: paths under it, and which of the names asked about they mention. */
export interface Named { paths: Set<string>; names: Set<string> }

/** Adds what one tracked file says. A name of word characters, dots and dashes is looked up token by token, the whole list at once; only
 *  a name holding something else is searched for by itself. As a whole name: `a.bin` is not named by `data.bin`. */
function readNames(text: string, under: RegExp, plain: ReadonlySet<string>, other: readonly (readonly [string, RegExp])[], into: Named): void {
  for (const m of text.matchAll(under)) into.paths.add((m[1] ?? '').replace(/\.+$/, ''));
  if (plain.size) {
    for (const [token] of text.matchAll(TOKEN)) {
      if (plain.has(token)) into.names.add(token);
      for (let dot = token.indexOf('.'); dot >= 0; dot = token.indexOf('.', dot + 1)) {
        const head = token.slice(0, dot);
        if (plain.has(head)) into.names.add(head);
      }
    }
  }
  for (const [name, pattern] of other) if (!into.names.has(name) && text.includes(name) && pattern.test(text)) into.names.add(name);
}

/** Reads what the checkouts track, each content once (lib/tracked-text.mts; KWB-617: it was one `git grep -f` of thousands of names per
 *  checkout, once for every checkout, and ran 11 hours). `changedIn` are the checkouts whose uncommitted changes are read too. */
export function namedIn(checkouts: readonly string[], scratch: string, names: readonly string[], deadline = Infinity,
  progress: (line: string) => void = () => {}, changedIn: readonly string[] = checkouts): Named {
  const found: Named = { paths: new Set(), names: new Set() };
  if (!names.length) return found;
  const under = new RegExp(`${literal(scratch)}/([\\w.@+-]+(?:/[\\w.@+-]+)*)`, 'g');
  const plain = new Set(names.filter((n) => PLAIN_NAME.test(n)));
  const other = [...new Set(names)].filter((n) => !PLAIN_NAME.test(n)).map((n) => [n, new RegExp(`(?<![\\w.-])${literal(n)}(?![\\w-])`)] as const);
  progress(`reading what tracked files name: ${checkouts.length} checkout(s)`);
  trackedTexts(checkouts, changedIn, deadline, (text) => readNames(text, under, plain, other, found));
  return found;
}

export interface ScratchRule { days: number; now: number; processes: Running; checkouts: readonly string[]; kept?: readonly string[]; named?: Named }

/** The units of one checkout's scratch folder that may go: old, untracked, unnamed and in no process's hands. */
export function oldScratch(checkout: string, scratch: string, rule: ScratchRule, units?: readonly Unit[]): Unit[] {
  const root = join(checkout, scratch);
  const old = (units ?? scratchUnits(root)).filter((u) => rule.now - u.changed > rule.days * 86_400_000);
  if (!old.length) return [];
  const tracked = git(checkout, ['ls-files', '-z', '--', scratch]);
  if (!tracked.ok) return [];   // git cannot say what is tracked: nothing goes
  const kept = tracked.stdout.split('\0').filter(Boolean).map((p) => join(checkout, p));
  const named = rule.named ?? namedIn(rule.checkouts, scratch, old.map((u) => basename(u.path)));
  const held = (path: string): boolean => rule.processes.rows.some((r) => r.cmd.includes(path)) || [...rule.processes.cwds.values()].some((d) => d === path || d.startsWith(`${path}/`));
  const cached = (path: string): boolean => (rule.kept ?? []).some((k) => path === k || path.startsWith(`${k}/`) || k.startsWith(`${path}/`));
  const recordings = recordingsOf(checkout, process.env['HOME']);
  return old.filter((u) => {
    if (cached(u.path) || reaches(u.path, recordings)) return false;
    const rel = slash(relative(root, u.path));
    return !kept.some((k) => k === u.path || k.startsWith(`${u.path}/`)) && !named.names.has(basename(u.path)) && !held(u.path) &&
      ![...named.paths].some((p) => rel === p || rel.startsWith(`${p}/`) || p.startsWith(`${rel}/`));
  });
}

export function removeScratch(units: readonly Unit[]): number {
  for (const u of units) rmSync(u.path, { recursive: true, force: true });
  return units.reduce((sum, u) => sum + u.bytes, 0);
}
