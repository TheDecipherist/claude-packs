// KWB-633: the sync probe's judges. A recorded loop of bars (cases long enough), a free-running period, an echo alone against the dry
// strikes, a row's own measured lag, and a note-value duration; each with what must still be red.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CASES, caseFor, judgeCase, lawOf, reportFault } from '../../../packs/audio-core/hooks/lib/sync-report.mts';
import type { Case, Law } from '../../../packs/audio-core/hooks/lib/sync-report.mts';
import { manifestFaults } from '../../../packs/audio-core/hooks/lib/time-manifest.mts';

const named = (name: string): Case => {
  const found = CASES.find((c) => c.name === name);
  if (!found) throw new Error(`no case ${name}`);
  return found;
};
const bpmAt = (c: Case, t: number): number => c.tempo.filter(([from]) => from <= t).at(-1)?.[1] ?? 120;
/** Onsets `beats` apart at the case's host tempo, from `from` seconds on. */
function every(c: Case, beats: number, from = 0, bpm = (t: number): number => bpmAt(c, t)): number[] {
  const out: number[] = [];
  for (let t = from; t < c.seconds; t += (beats * 60) / bpm(t)) out.push(t);
  return out;
}
const audio = (onsets: number[], more: Record<string, unknown> = {}) => ({ onsets, maxStep: 0.1, ...more });
const said = (c: Case, beats: number, onsets: number[], law: Law = {}, more = {}): string | null => judgeCase(c, beats, audio(onsets, more), law);

test('a loop of two bars at 90 BPM has its periods to judge, and a short division keeps the cases as they were', () => {
  const long = caseFor(named('host90'), 8);
  assert.ok(long.seconds >= 4 * 8 * (60 / 90), `${long.seconds} s`);
  assert.equal(said(long, 8, every(long, 8, 8 * (60 / 90))), null);
  for (const c of CASES) assert.deepEqual(caseFor(c, 0.5), c);
  const change = caseFor(named('tempo-change'), 8);
  const at = change.tempo[1]?.[0] ?? 0;
  assert.ok(at >= 2 * 8 * 0.5 && change.seconds >= at + 4 * 8 * (60 / 90), `change at ${at}, ${change.seconds} s`);
});

test('a period judge takes onsets placed anywhere, one division apart, and fails a deaf rate', () => {
  const c = named('host90');
  assert.equal(said(c, 1, every(c, 1, 0.21), { judge: 'period' }), null);
  assert.match(said(c, 1, every(c, 1, 0.21)) ?? '', /off the 1-beat grid/, 'the grid judge holds its place');
  assert.match(said(c, 1, every(c, 1, 0.21, () => 120), { judge: 'period' }) ?? '', /the period from .* is 0\.500 s/);
});

test('an echo alone is judged against the dry strikes', () => {
  const c = named('host90');
  const dry = [0.3, 2.3, 4.3, 6.3];
  const wet = (bpm: number) => dry.map((t) => t + 0.5 * (60 / bpm));
  assert.equal(said(c, 0.5, wet(90), { judge: 'echo' }, { dry }), null);
  assert.match(said(c, 0.5, wet(120), { judge: 'echo' }, { dry }) ?? '', /the echo at 0\.300 s is 0\.250 s long/);
  assert.match(said(c, 0.5, wet(90), { judge: 'echo' }) ?? '', /no "dry"/);
});

test('a row\'s own lag lets it be that late, never early, and needs its source', () => {
  const c = named('host90');
  const law: Law = { tolerance: { lateClocks: 1, lateSeconds: 0.01, source: 'the control step' } };
  const late = (by: number) => every(c, 1).map((t) => t + by);
  assert.equal(said(c, 1, late(0.035), law), null);
  assert.match(said(c, 1, late(0.035)) ?? '', /off the 1-beat grid/);
  assert.match(said(c, 1, late(0.06), law) ?? '', /off the 1-beat grid/);
  assert.match(said(c, 1, late(-0.02).filter((t) => t > 0), law) ?? '', /off the 1-beat grid/);
  assert.match(said(c, 0.05, late(0), law) ?? '', /half the division/);
  const row = { id: 'a.b', kind: 'rhythm', sync: ['host', 'internal', 'midi'], divisions: ['1/8'], default: 'free', probe: 'p', files: ['src/**'] };
  assert.deepEqual(manifestFaults({ destinations: [{ ...row, ...law, judge: 'echo' }] }), []);
  assert.match(manifestFaults({ destinations: [{ ...row, tolerance: { lateClocks: 1 } }] }).join(), /where the lag comes from/);
  assert.match(manifestFaults({ destinations: [{ ...row, judge: 'ear' }] }).join(), /"judge" is one of/);
});

test('a duration judge holds each span to the note value', () => {
  const c = named('host140');
  const spans = (bpm: number) => [0.2, 2.2, 4.2].map((t) => [t, t + 2 * (60 / bpm)]);
  assert.equal(said(c, 2, [], { judge: 'duration' }, { spans: spans(140) }), null);
  assert.match(said(c, 2, [], { judge: 'duration' }, { spans: spans(120) }) ?? '', /the span at 0\.200 s is 1\.000 s long/);
});

test('a report judged by another judge or tolerance is stale', () => {
  const report = { code: 'k', verdict: 'pass', plantRed: true, cases: Object.fromEntries(CASES.map((c) => [c.name, 'pass'])) };
  assert.equal(reportFault(report, 'k'), null);
  assert.match(reportFault(report, 'k', lawOf({ judge: 'period' })) ?? '', /measure again/);
  assert.equal(reportFault({ ...report, law: lawOf({ judge: 'period' }) }, 'k', lawOf({ judge: 'period' })), null);
});
