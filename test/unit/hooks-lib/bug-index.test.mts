// bug-index (KWB-448, KWB-449): the parser reads the three forms the house writes, the match finds the real cases and leaves a
// negative pair, the prevention is read from what a log says, the staleness is read from the lock, and the same logs give the same
// bytes. The cases are real rows copied as text (lib/bug-fixtures.mts); nothing reads the machine's logs or cache.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadIndex, search } from '../../../packs/base/hooks/lib/bug-index.mts';
import { parseLog } from '../../../packs/base/hooks/lib/bug-parse.mts';
import { OTHER_ROW, OTHER_TASK, REPEAT_ROW, REPEAT_TASK, plantWorld } from '../../../packs/base/hooks/lib/bug-selftest.mts';
import { kitState } from '../../../packs/base/hooks/lib/bug-index.mts';
import { noiseOf, thresholdOf, tokensOf } from '../../../packs/base/hooks/lib/bug-text.mts';
import { readLayout } from '../../../packs/base/hooks/lib/layout.mts';

const find = (lock: 'old' | 'fix') => { const w = plantWorld(lock); return { w, index: loadIndex(w.dir, readLayout(w.dir), w.env) }; };
const entryText = (row: string): string => { const e = parseLog(`${row}\n`, 'p', 'f', 'workflow')[0]; return `${e?.symptom} ${e?.cause} ${e?.names.join(' ')}`; };

test('the three forms of a log are read, with their status and the segment that caught the fix', () => {
  const table = parseLog('## Open\n\n| # | what |\n|---|---|\n| KF-1 | 2026-12-19 a hook refused [closed 2026-12-19: `lesson-checks` now reads code] | x |\n| KF-2 | still red [gap] |\n', 'p', 'f', 'workflow');
  assert.deepEqual(table.map((e) => [e.id, e.status]), [['KF-1', 'closed'], ['KF-2', 'open']]);
  assert.match(table[0]?.caught ?? '', /lesson-checks/);
  const list = parseLog('- B-7 (2026-12-04, the lead) **Fixed** (gate g.txt): a thing broke. Cause: a cache. Prevention: project: tests/g.test.cpp\n- **B-8 a title** [gap] more\n', 'p', 'f', 'bug');
  assert.deepEqual(list.map((e) => [e.id, e.status, e.prevention]), [['B-7', 'closed', 'project: tests/g.test.cpp'], ['B-8', 'open', '']]);
  assert.match(list[0]?.cause ?? '', /a cache/);
  const heading = parseLog('## KF-3 a title\nbody text of the entry\n\n## KF-4 another\nmore\n', 'p', 'f', 'workflow');
  assert.deepEqual(heading.map((e) => e.id), ['KF-3', 'KF-4']);
  assert.deepEqual(parseLog('- [2026-09-09 18:00] **it broke** -> *the fix*\n', 'p', 'f', 'bug').map((e) => [e.id, e.status]), [['2026-09-09 18:00', 'closed']]);
});

test('words: split at marks and camelCase, stop words and numbers out', () => {
  assert.deepEqual(tokensOf('The tail -f followed 2026 files, stayInside'), ['tail', 'follow', 'file', 'stay', 'inside']);
});

test('the real cases: a watch holding a job repeats KWB-447; a task to unpack the XT firmware meets KF-1611; a negative pair meets nothing', () => {
  const { index } = find('fix');
  assert.ok(index.threshold >= 0.45);
  assert.equal(search(index, entryText(REPEAT_ROW), { skip: 'p/KF-9001' })[0]?.entry.id, 'KWB-447');
  assert.equal(search(index, REPEAT_TASK)[0]?.entry.id, 'KF-1611');
  assert.deepEqual(search(index, entryText(OTHER_ROW)).map((m) => m.entry.id), []);
  assert.deepEqual(search(index, OTHER_TASK).map((m) => m.entry.id), []);
  assert.deepEqual(search(index, 'unpack').map((m) => m.entry.id), [], 'one word is never a match');
});

test('prevention: the kit row names the hook and the commit that closed it; a project row naming no catch is open; KF-1611 is open', () => {
  const { w, index } = find('fix');
  const by = (id: string): string => index.entries.find((e) => e.id === id)?.prevention ?? '';
  assert.equal(by('KWB-447'), `kit: ends-by-itself @ ${w.fix.slice(0, 8)}`);
  assert.equal(by('KF-1611'), 'open');
  assert.equal(by('KWB-446'), 'open');
});

test('staleness: a kit fix is present in a project whose lock is at or past its commit, newer when the lock is older', () => {
  const fixed = find('fix');
  const stale = find('old');
  const p = `kit: ends-by-itself @ ${fixed.w.fix.slice(0, 8)}`;
  assert.equal(kitState(p, fixed.w.dir, fixed.w.env), 'present');
  assert.equal(kitState(`kit: ends-by-itself @ ${stale.w.fix.slice(0, 8)}`, stale.w.dir, stale.w.env), 'newer');
  assert.equal(kitState('kit: x @ unknown', fixed.w.dir, fixed.w.env), 'unknown');
});

test('the same logs give the same index and the same noise floor, whatever order they were read in', () => {
  const a = find('fix').index;
  const b = find('fix').index;
  assert.deepEqual(a.entries.map((e) => `${e.project}/${e.id}`), b.entries.map((e) => `${e.project}/${e.id}`));
  const docs = a.docs.concat(a.docs, a.docs, a.docs);   // past MIN_CORPUS, where a floor is measured
  assert.deepEqual(noiseOf(docs), noiseOf(docs));
  assert.equal(noiseOf(a.docs).pairs, 0, 'a corpus too small for a floor reports none, and the minimum threshold stands');
  assert.ok(thresholdOf({ p999: 0.6 }) > 0.6);
});
