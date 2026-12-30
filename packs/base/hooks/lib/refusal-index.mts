// The refusals of the last seven days, read a piece at a time (KWB-607): only the bytes added since the last look are read, and
// only of the refusal and verdict logs, never the events. Kept in .claude/state/refusal-watch.json.
import { closeSync, openSync, readSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { checkoutsOf } from './checkouts.mts';
import { isRefusalRow } from './event-log.mts';
import { ensureDir } from './files.mts';
import { asRecord, parseJson, readJson, writeJson } from './json.mts';

export const WINDOW_MS = 7 * 86_400_000;
export interface Row { id: string; t: string; hook: string; shapes: string[] }
export interface Index { read: Record<string, number>; rows: Record<string, Row>; verdicts: Record<string, string>; told: string[] }

const STATE = join('.claude', 'state', 'refusal-watch.json');
// the archive holds only logs older than 14 days, outside the window: the live folder is all there is to read
const LOG = /^(refusals|verdicts)(?:-\d{8}-\d{6}(?:-\d+)?)?\.jsonl$/;
// the Stop send-backs ask for work; they are no mistake in what was written
const SEND_BACKS: ReadonlySet<string> = new Set(['refusals-judged', 'run-keeps-going', 'making-check', 'agents-held']);

/** The mistake a refusal is of, with the names, numbers and paths of this one time taken out. */
export function shapesOf(hook: string, reason: string): string[] {
  if (hook === 'lesson-checks') return [...reason.matchAll(/^\s*\[([a-z0-9-]+)\]/gm)].map((m) => `lesson-checks ${m[1]}`);
  const first = reason.split('\n').find((l) => l.trim()) ?? '';
  return [`${hook}: ${first.replace(/^(?:BLOCKED|REFUSED) by [\w-]+:?\s*/, '').replace(/^[\w-]+:\s*/, '')
    .replace(/`[^`]*`|"[^"]*"/g, '…').replace(/\S*\/\S*/g, '<path>').replace(/\d+/g, 'N').slice(0, 80)}`];
}

// The text added to a file since `from`, whole lines only, and how far that reaches.
function added(file: string, from: number): { text: string; to: number } {
  const size = statSync(file).size;
  const start = size < from ? 0 : from;   // smaller than before: the log rotated and a new one started
  const buffer = Buffer.alloc(size - start);
  const fd = openSync(file, 'r');
  try { readSync(fd, buffer, 0, buffer.length, start); } finally { closeSync(fd); }
  const whole = buffer.lastIndexOf(10) + 1;
  return { text: buffer.subarray(0, whole).toString('utf8'), to: start + whole };
}

function take(index: Index, kind: string, text: string, since: number): void {
  for (const line of text.split('\n')) {
    const r = line ? asRecord(parseJson(line)) : null;
    const id = r?.['id'];
    if (!r || typeof id !== 'string') continue;
    if (kind === 'verdicts') { index.verdicts[id] = String(r['verdict']); continue; }
    const hook = String(r['hook']);
    if (!isRefusalRow(r) || SEND_BACKS.has(hook) || Date.parse(String(r['t'])) < since) continue;
    index.rows[id] = { id, t: String(r['t']), hook, shapes: shapesOf(hook, String(r['reason'] ?? '')) };
  }
}

/** The index brought up to now; the caller saves it. */
export function refresh(root: string, now = Date.now()): Index {
  const index = readJson<Index>(join(root, STATE)) ?? { read: {}, rows: {}, verdicts: {}, told: [] };
  const since = now - WINDOW_MS;
  for (const checkout of checkoutsOf(root)) {
    const logs = join(checkout, '.claude', 'logs');
    let names: string[] = [];
    try { names = readdirSync(logs); } catch { continue; }
    for (const name of names.sort()) {
      const kind = LOG.exec(name)?.[1];
      if (!kind) continue;
      const file = join(logs, name);
      try {
        if (statSync(file).mtimeMs < since) continue;
        const { text, to } = added(file, index.read[file] ?? 0);
        index.read[file] = to;
        take(index, kind, text, since);
      } catch { /* taken or rotated under us: the next look reads it */ }
    }
  }
  for (const [id, row] of Object.entries(index.rows)) if (Date.parse(row.t) < since) delete index.rows[id];
  return index;
}

export function save(root: string, index: Index): void {
  ensureDir(join(root, '.claude', 'state'));
  writeJson(join(root, STATE), index);
}
