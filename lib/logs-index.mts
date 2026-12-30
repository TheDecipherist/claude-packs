// The events of a project, totalled without reading a log twice (KWB-605: `logs` took over two minutes on 800 MB). A rotated log
// never changes, so its totals are kept in that checkout's .claude/logs/summary.json, under the name it has plain and archived; only
// the live log is read again.
import { basename, join } from 'node:path';
import { checkoutsOf } from '../packs/base/hooks/lib/checkouts.mts';
import { asRecord, parseJson, readJson, writeJson } from '../packs/base/hooks/lib/json.mts';
import { logFiles, readLogText } from '../packs/base/hooks/lib/log-retention.mts';

export interface HookTotals { calls: number; ms: Record<string, number> }
export interface Digest { calls: number; first: string; last: string; hooks: Record<string, HookTotals>; passes: Record<string, string> }

export const passKey = (session: unknown, file: unknown, hook: unknown): string => `${String(session)}\n${String(file)}\n${String(hook)}`;

const empty = (): Digest => ({ calls: 0, first: '', last: '', hooks: {}, passes: {} });
const earlier = (a: string, b: string): string => (a && (!b || a < b) ? a : b);
const later = (a: string, b: string): string => (a > b ? a : b);

function add(into: Digest, from: Digest): void {
  into.calls += from.calls;
  into.first = earlier(into.first, from.first);
  into.last = later(into.last, from.last);
  for (const [hook, h] of Object.entries(from.hooks)) {
    const have = into.hooks[hook] ??= { calls: 0, ms: {} };
    have.calls += h.calls;
    for (const [ms, n] of Object.entries(h.ms)) have.ms[ms] = (have.ms[ms] ?? 0) + n;
  }
  for (const [key, t] of Object.entries(from.passes)) into.passes[key] = later(into.passes[key] ?? '', t);
}

// One log file's totals. A pass is kept only for the calls something refused: no later refusal can be followed by an earlier line.
function digestOf(file: string, wanted: ReadonlySet<string>): Digest {
  const out = empty();
  for (const line of readLogText(file).split('\n')) {
    const e = line ? asRecord(parseJson(line)) : null;
    if (!e) continue;
    const t = typeof e['t'] === 'string' ? e['t'] : '';
    const one: Digest = { calls: 1, first: t, last: t, hooks: {}, passes: {} };
    for (const h of Array.isArray(e['hooks']) ? e['hooks'].map(asRecord) : []) {
      if (!h) continue;
      const hook = String(h['hook'] ?? '');
      one.hooks[hook] = { calls: 1, ms: { [String(Number(h['ms']) || 0)]: 1 } };
      const key = passKey(e['session'], e['file'], hook);
      if (h['code'] === 0 && e['file'] && wanted.has(key)) one.passes[key] = t;
    }
    add(out, one);
  }
  return out;
}

/** The project's events in one digest, over every checkout; `wanted` are the refused (session, file, hook) keys. */
export function eventTotals(dir: string, wanted: ReadonlySet<string>): Digest {
  const all = empty();
  for (const checkout of checkoutsOf(dir)) {
    const logs = join(checkout, '.claude', 'logs');
    const cacheFile = join(logs, 'summary.json');
    const cache = readJson<Record<string, Digest>>(cacheFile) ?? {};
    let grew = false;
    for (const file of logFiles(logs, (n) => /^events-.*\.jsonl$/.test(n))) {
      const key = basename(file).replace(/\.gz$/, '');   // the same log after it moved to the archive
      if (cache[key]) continue;
      cache[key] = digestOf(file, wanted);
      grew = true;
    }
    if (grew) writeJson(cacheFile, cache);
    for (const digest of Object.values(cache)) add(all, digest);
    add(all, digestOf(join(logs, 'events.jsonl'), wanted));
  }
  return all;
}

/** The median of a histogram of milliseconds, as the middle of the list it counts. */
export function middleOf(ms: Readonly<Record<string, number>>): number {
  const rows = Object.entries(ms).map(([v, n]) => [Number(v), n] as const).sort(([a], [b]) => a - b);
  let left = Math.floor(rows.reduce((sum, [, n]) => sum + n, 0) / 2);
  for (const [value, n] of rows) { if (left < n) return value; left -= n; }
  return 0;
}
