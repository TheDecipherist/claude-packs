// `logs` reads a rotated log once (KWB-605): a rotated file never changes, so its totals are kept beside it; only the live file is
// read again. And several refusals are marked in one command.
import { toJson } from '../../../packs/base/hooks/lib/json.mts';
import { readFileSync, statSync } from 'node:fs';
import { assert, fresh, join, mkdirSync, test, writeFileSync } from '../../kit-cli.mts';
import { logsCommand, logsSummary } from '../../../lib/logs.mts';

const line = (o: unknown): string => `${toJson(o)}\n`;
const event = (t: string, code: number, ms: number): string => line({ t, session: 's', file: 'a.ts', hooks: [{ hook: 'h', ms, code }] });
const refusal = (id: string, t: string): string => line({ id, t, hook: 'h', code: 2, session: 's', file: 'a.ts', reason: 'no' });

test('a rotated file is summarised once, and the totals are the same (KWB-605)', () => {
  const dir = fresh('logs-index-');
  const logs = join(dir, '.claude/logs');
  mkdirSync(logs, { recursive: true });
  const rotated = join(logs, 'events-20260101-000000.jsonl');
  writeFileSync(rotated, event('2026-01-01T00:00:00Z', 2, 10) + event('2026-01-01T00:00:02Z', 0, 30));
  writeFileSync(join(logs, 'events.jsonl'), event('2026-01-02T00:00:00Z', 0, 20));
  writeFileSync(join(logs, 'refusals.jsonl'), refusal('r1', '2026-01-01T00:00:00Z'));
  const first = logsSummary(dir);
  assert.equal(first.calls, 3);
  assert.equal(first.rows[0]?.passedAfter, 1);
  // same size, other bytes: a second run that read the file again would see it
  writeFileSync(rotated, ' '.repeat(statSync(rotated).size));
  assert.deepEqual(logsSummary(dir), first);
  assert.ok(readFileSync(join(logs, 'summary.json'), 'utf8').includes('events-20260101-000000.jsonl'));
});

test('several refusals are marked in one command', () => {
  const dir = fresh('logs-mark-');
  mkdirSync(join(dir, '.claude/logs'), { recursive: true });
  writeFileSync(join(dir, '.claude/logs/refusals.jsonl'), refusal('r1', 't1') + refusal('r2', 't2'));
  assert.equal(logsCommand(dir, ['mark', 'r1,r2', 'right', 'fixed'], () => {}), 0);
  assert.equal(readFileSync(join(dir, '.claude/logs/verdicts.jsonl'), 'utf8').trim().split('\n').length, 2);
});
