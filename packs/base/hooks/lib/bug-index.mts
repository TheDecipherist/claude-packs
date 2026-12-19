// bug-index: one index of past bugs, fixes and lessons across the house's projects and the kit's own KWB log (KWB-448, KWB-449),
// each entry with its PREVENTION: `kit: <hook|rule|skill|check id> @ <kit commit>`, `project: <path>`, `none: <why>` or `open`. The
// field is read from a `Prevention:` the entry names, else from what the log says caught it (a kit name in a closed segment, a KWB
// number the kit closed, a path); where nothing says, it is `open`. Matching is plain scored text (bug-text.mts), with a noise floor
// measured on random pairs of this corpus and a threshold past it. See docs/bug-index.md.
//   loadIndex(root, layout, env) -> BugIndex     the cache refreshed, entries resolved and folded, the corpus ready
//   search(index, text, { skip, limit }) -> Match[]   the entries scoring past the threshold, best first
//   kitState(index, prevention, root, env) -> 'present' | 'newer' | 'unknown'   whether the project's installed kit holds a kit fix
import { join, resolve } from 'node:path';
import type { BugEntry } from './bug-parse.mts';
import { kitDirOf, refresh } from './bug-sources.mts';
import type { KitInfo } from './bug-sources.mts';
import { corpusOf, noiseOf, thresholdOf, tokensOf } from './bug-text.mts';
import type { Corpus } from './bug-text.mts';
import { gitRun } from './git-run.mts';
import { readJson } from './json.mts';
import type { Layout, Lock } from './types.d.mts';

type Env = Readonly<Record<string, string | undefined>>;

/** An entry as the index holds it: resolved prevention, and the projects that logged the same words. */
export interface Resolved extends BugEntry { prevention: string; also: string[] }
export interface BugIndex {
  entries: Resolved[]; corpus: Corpus; docs: string[][];
  noise: ReturnType<typeof noiseOf>; threshold: number; kit: KitInfo | null; skipped: string[];
}
export interface Match { entry: Resolved; score: number; shared: string[] }

/** A single word in common is never a match, whatever it scores. */
export const MIN_SHARED = 2;
const NONE = /\b(no code fault|not a (?:code )?fault|no fault|working as designed|won't fix|wontfix|superseded|dropped|by design)\b/i;
/** One pattern for every kit name, longest first, so the first mention in a text is found in one pass. */
const namesPattern = (ids: readonly string[]): RegExp | null => (ids.length
  ? new RegExp(`(?<![\\w-])(?:${[...ids].sort((a, b) => b.length - a.length).map((i) => i.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\w-])`) : null);

/** The roots whose projects are indexed: `bugIndex.roots` of the layout (paths from the project), else the folder the project sits in. */
export function rootsOf(root: string, layout: Layout): string[] {
  const set = (layout as unknown as Record<string, { roots?: unknown } | undefined>)['bugIndex']?.roots;
  const given = Array.isArray(set) ? set.filter((r): r is string => typeof r === 'string') : [];
  return (given.length ? given : ['..']).map((r) => resolve(root, r.replace(/^~(?=\/)/, process.env.HOME ?? '~')));
}

function resolveOne(e: BugEntry, kit: KitInfo | null, kwb: ReadonlyMap<string, string>, names: RegExp | null): string {
  const sha = (id: string): string => kit?.commits[id] ?? 'unknown';
  if (e.prevention) {
    const kind = /^(kit|project|none|open)\b/i.exec(e.prevention)?.[1]?.toLowerCase() ?? 'open';
    return kind === 'kit' && !e.prevention.includes('@') ? `${e.prevention} @ ${sha(e.id)}` : e.prevention.replace(/^open.*/i, 'open');
  }
  if (e.status === 'open') return 'open';
  if (NONE.test(e.caught)) return `none: ${NONE.exec(e.caught)?.[0] ?? 'not a fault'}`;
  const named = names?.exec(e.caught)?.[0];
  if (e.project === 'claude-packs') return `kit: ${named ?? e.id} @ ${sha(e.id)}`;
  const cited = /\bKWB-\d+\b/.exec(`${e.caught} ${e.symptom} ${e.cause}`)?.[0];
  if (cited && kwb.has(cited)) return `kit: ${kwb.get(cited)} @ ${sha(cited)}`;
  if (named && /\b(kit|claude-packs)\b/i.test(e.caught)) return `kit: ${named} @ unknown`;
  const path = /[\w.-]+\/[\w./-]+\.\w+/.exec(e.caught)?.[0];
  return path ? `project: ${path}` : 'open';
}

/** The entries of a cache, resolved; entries with the same tokens in several projects folded to one that says where else. */
export function resolved(files: Record<string, { entries: BugEntry[] }>, kit: KitInfo | null): Resolved[] {
  const all = Object.keys(files).sort().flatMap((f) => files[f]?.entries ?? []);
  const kwb = new Map<string, string>();
  const names = namesPattern(kit?.ids ?? []);
  for (const e of all) if (e.project === 'claude-packs' && e.status === 'closed') kwb.set(e.id, resolveOne(e, kit, kwb, names).replace(/^kit: (.*) @ .*$/, '$1'));
  const byToks = new Map<string, Resolved>();
  for (const e of all) {
    const r: Resolved = { ...e, prevention: resolveOne(e, kit, kwb, names), also: [] };
    const had = e.toks.length > 20 ? byToks.get(e.toks) : undefined;
    if (had) { if (!had.also.includes(e.project) && had.project !== e.project) had.also.push(e.project); continue; }
    byToks.set(e.toks.length > 20 ? e.toks : `${e.project}/${e.id}`, r);
  }
  return [...byToks.values()].sort((a, b) => (a.project + a.id < b.project + b.id ? -1 : 1));
}

export function loadIndex(root: string, layout: Layout, env: Env): BugIndex {
  const { cache } = refresh(rootsOf(root, layout), root, env);
  const entries = resolved(cache.files, cache.kit);
  const docs = entries.map((e) => e.toks.split(' ').filter(Boolean));
  const noise = noiseOf(docs);
  return { entries, corpus: corpusOf(docs), docs, noise, threshold: thresholdOf(noise), kit: cache.kit, skipped: cache.skipped };
}

/** The entries that score past the threshold against a text, best first; `skip` leaves out the entry that is the query itself. */
export function search(index: BugIndex, text: string, { skip = '', limit = 5 }: { skip?: string; limit?: number } = {}): Match[] {
  const query = index.corpus.salient(tokensOf(text));
  if (query.length < 2) return [];
  const out: Match[] = [];
  index.entries.forEach((entry, i) => {
    if (skip && `${entry.project}/${entry.id}` === skip) return;
    const score = index.corpus.score(query, i);
    if (score < index.threshold) return;
    const shared = query.filter((t) => index.docs[i]?.includes(t));
    if (shared.length >= MIN_SHARED) out.push({ entry, score, shared: shared.slice(0, 6) });
  });
  return out.sort((a, b) => b.score - a.score || (a.entry.id < b.entry.id ? -1 : 1)).slice(0, limit);
}

/** Whether the kit this project installed holds the fix a `kit: ... @ <commit>` prevention names. */
export function kitState(prevention: string, root: string, env: Env): 'present' | 'newer' | 'unknown' {
  const fix = /@\s*([0-9a-f]{7,40})\b/.exec(prevention)?.[1];
  const lock = readJson<Partial<Lock>>(join(root, '.claude', 'claude-packs.lock.json'))?.kitCommit;
  const dir = kitDirOf(root, env);
  if (!fix || typeof lock !== 'string' || !dir) return 'unknown';
  const r = gitRun(['merge-base', '--is-ancestor', fix, lock], { cwd: dir, env });
  return r.status === 0 ? 'present' : r.status === 1 ? 'newer' : 'unknown';
}
