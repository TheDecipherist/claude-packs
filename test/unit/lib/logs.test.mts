// lib/logs.mts: refusals joined to verdicts, crashes and their clears, the summary.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { clearedAt, clearsOf, logsCommand, logsSummary } from '../../../lib/logs.mjs';
import { put, readText, scratchDir } from '../../../packs/base/hooks/lib/files.mts';

const jsonl = (rows: readonly object[]): string => `${rows.map((r) => JSON.stringify(r)).join('\n')}\n`;

const project = (): string => {
  const dir = scratchDir('logs-');
  put(join(dir, '.claude/logs/refusals.jsonl'), jsonl([
    { id: 'r1', t: '2026-01-01T00:00:01Z', hook: 'h', code: 2, file: 'a.ts', reason: 'no\nmore', session: 's' },
    { id: 'r2', t: '2026-01-01T00:00:02Z', hook: 'h', code: 2, file: 'b.ts', reason: 'again', session: 's' },
  ]));
  put(join(dir, '.claude/logs/crashes.jsonl'), `${jsonl([{ id: 'c1', t: '2026-01-01T00:00:03Z', hook: 'boom', reason: 'TypeError' }])}not json\n`);
  put(join(dir, '.claude/logs/events.jsonl'), jsonl([
    { t: '2026-01-01T00:00:05Z', session: 's', file: 'a.ts', hooks: [{ hook: 'h', ms: 4, code: 0 }] },
    { t: '2026-01-01T00:00:06Z', session: 's', file: 'z.ts', hooks: [{ hook: 'h', ms: 8, code: 0 }] },
  ]));
  return dir;
};

test('mark joins a verdict to a refusal; a crash or an unknown id is refused with its reason', () => {
  const dir = project();
  const said: string[] = [];
  const log = (l: string): number => said.push(l);
  assert.equal(logsCommand(dir, ['mark', 'r1', 'wrong', 'it', 'was', 'fine'], log), 0);
  assert.match(readText(join(dir, '.claude/logs/verdicts.jsonl')) ?? '', /"id":"r1","verdict":"wrong","why":"it was fine"/);
  assert.throws(() => logsCommand(dir, ['mark', 'c1', 'right', 'x'], log), /is a crash/);
  assert.throws(() => logsCommand(dir, ['mark', 'nope', 'right', 'x'], log), /no refusal nope/);
  assert.throws(() => logsCommand(dir, ['mark', 'r2', 'maybe', 'x'], log), /use `logs mark/);
  logsCommand(dir, ['refusals', '--open'], log);
  assert.ok(said.some((l) => l.startsWith('r2 ') && l.endsWith('again')), 'r2 is still open');
  assert.ok(!said.some((l) => l.startsWith('r1 ')), 'r1 is judged, so --open leaves it out');
  assert.equal(said.at(-1), '1 refusal(s)');
});

test('logs refusals --verdict wrong lists only the refusals judged wrong, each with its why', () => {
  const dir = project();
  const said: string[] = [];
  const log = (l: string): number => said.push(l);
  logsCommand(dir, ['mark', 'r1', 'wrong', 'it', 'was', 'fine'], log);
  logsCommand(dir, ['mark', 'r2', 'right', 'a', 'real', 'fault'], log);
  said.length = 0;
  logsCommand(dir, ['refusals', '--verdict', 'wrong'], log);
  assert.ok(said.some((l) => l.startsWith('r1 ') && l.includes('\n  why: it was fine\n')), said.join('|'));
  assert.ok(!said.some((l) => l.startsWith('r2 ')), 'r2 is judged right, so --verdict wrong leaves it out');
  assert.equal(said.at(-1), '1 refusal(s)');
  assert.throws(() => logsCommand(dir, ['refusals', '--verdict', 'maybe'], log), /--verdict right\|wrong/);
});

test('a clear hides the crashes before it; a later crash is open again; clear needs a crash and a reason', () => {
  const dir = project();
  const said: string[] = [];
  const log = (l: string): number => said.push(l);
  assert.throws(() => logsCommand(dir, ['clear', 'boom', 'fixed'], log), /use `logs clear/);
  assert.throws(() => logsCommand(dir, ['clear', 'quiet', 'fixed', 'x'], log), /no crash of quiet/);
  logsCommand(dir, ['clear', 'boom', 'fixed', 'patched'], log);
  const clears = clearsOf(dir);
  assert.ok(clearedAt(clears, 'boom') > '2026-01-01T00:00:03Z', 'the clear is stamped after the crash');
  assert.equal(clearedAt(clears, 'other'), '');
  logsCommand(dir, ['crashes'], log);
  assert.ok(said.some((l) => /^c1 \S+ boom cleared\n {2}-\n {2}TypeError$/.test(l)), said.join('|'));
});

test('the summary counts calls, refusals by verdict, crashes and a pass after a refusal', () => {
  const dir = project();
  logsCommand(dir, ['mark', 'r1', 'right', 'ok'], () => 0);
  const s = logsSummary(dir);
  assert.equal(s.calls, 2);
  const h = s.rows.find((r) => r.hook === 'h');
  assert.deepEqual([h?.calls, h?.refused, h?.right, h?.wrong, h?.open, h?.passedAfter], [2, 2, 1, 0, 1, 1]);
  assert.equal(s.rows.find((r) => r.hook === 'boom')?.crashed, 1);
});

test('an empty project says nothing is logged', () => {
  const said: string[] = [];
  assert.equal(logsCommand(scratchDir('logs-empty-'), [], (l) => said.push(l)), 0);
  assert.match(said[0] ?? '', /no calls logged yet/);
});

// Review fx-1 finding 24: logs.mts and logs-usage.mts do not import each other; both read the log through logs-read.mts.
test('logs-usage.mts does not import logs.mts (no import cycle)', () => {
  const usage = readText(join(import.meta.dirname, '../../../lib/logs-usage.mts')) ?? '';
  assert.doesNotMatch(usage, /from '\.\/logs\.mts'/);
  assert.match(usage, /from '\.\/logs-read\.mts'/);
});

// KWB-next (2026-11-21): a halt (stay-inside's `continue: false`, code 0) is a refusal to judge, not an old crash line
test('a halt in the refusal log is listed open, can be marked, and is no crash', () => {
  const dir = scratchDir('logs-halt-');
  put(join(dir, '.claude/logs/refusals.jsonl'), jsonl([
    { id: 'h1', t: '2026-01-01T00:00:01Z', hook: 'stay-inside', code: 0, halt: true, reason: 'STOPPED by stay-inside', session: 's' },
  ]));
  const said: string[] = [];
  const log = (l: string): number => said.push(l);
  logsCommand(dir, ['refusals', '--open'], log);
  assert.ok(said.some((l) => l.startsWith('h1 ')), `the halt is open: ${said.join(' | ')}`);
  said.length = 0;
  logsCommand(dir, ['crashes'], log);
  assert.ok(!said.some((l) => l.startsWith('h1 ')), 'and no crash');
  assert.equal(logsCommand(dir, ['mark', 'h1', 'wrong', 'the', 'user', 'asked', 'for', 'it'], log), 0);
});

// KWB-next (2026-11-21): a send-back's reason is several lines (making-check: a header, then each missing name); the list printed its first
// line only, "making-check sent this turn back:", and a task read the send-back as empty and logged it as a fault (supernova2_monitor WB-38)
test('logs refusals prints a reason of several lines whole, up to its limit, saying how many more', () => {
  const dir = scratchDir('logs-lines-');
  const many = Array.from({ length: 20 }, (_, i) => `- line ${i + 1}`).join('\n');
  put(join(dir, '.claude/logs/refusals.jsonl'), jsonl([
    { id: 'm1', t: '2026-01-01T00:00:01Z', hook: 'making-check', code: 2, reason: 'making-check sent this turn back:\n- the making line does not name part', session: 's' },
    { id: 'm2', t: '2026-01-01T00:00:02Z', hook: 'h', code: 2, reason: `head\n${many}`, session: 's' },
  ]));
  const said: string[] = [];
  logsCommand(dir, ['refusals', '--open'], (l: string): number => said.push(l));
  const text = said.join('\n');
  assert.match(text, /does not name part/, 'the second line of the reason is printed');
  assert.match(text, /- line 11/);
  assert.doesNotMatch(text, /- line 12\b/, 'up to 12 lines');
  assert.match(text, /9 more lines/);
});

test('the command line passes logs its own --hook (the global --hook switch is new-pack\'s), so the filter holds', async () => {
  const { run } = await import('../../kit-cli.mts');
  const dir = project();
  put(join(dir, '.claude/logs/refusals.jsonl'), jsonl([
    { id: 'r1', t: '2026-01-01T00:00:01Z', hook: 'h', code: 2, file: 'a.ts', reason: 'no', session: 's' },
    { id: 'r3', t: '2026-01-01T00:00:03Z', hook: 'other', code: 2, file: 'c.ts', reason: 'elsewhere', session: 's' },
  ]));
  const out = run(dir, 'logs', 'refusals', '--hook', 'h');
  assert.match(out, /^r1 /m);
  assert.doesNotMatch(out, /^r3 /m, out);
  assert.match(out, /^1 refusal\(s\)$/m);
});
