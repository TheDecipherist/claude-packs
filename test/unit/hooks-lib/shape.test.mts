// shape.mts and its parts (shape-model, shape-lines, shape-hits, shape-lists): the manifest reads and validates, a literal
// instance is found by number, role, array index and hand list, an example line excuses it, and a bad manifest is handled.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { addedFindings, classify, findInstanceLiterals, findInstanceLiteralsCached, isExampleLine, normaliseShape, quoteRow, readShape, validateShape } from '../../../packs/base/hooks/lib/shape.mts';
import { escapeRegExp } from '../../../packs/base/hooks/lib/glob.mts';

const manifest = { concepts: { slot: { shape: 'many', count: 4, generator: 'slotId(i, f)', selectors: { activeSlot: 'the one playing' }, constants: { kHome: { instance: 0, reason: 'home' } } } }, exclude: [] };
const shape = normaliseShape(manifest);
const hits = (text: string): string[] => findInstanceLiterals(text, 'a.cpp', shape).map((f) => f.instance);

// supernova2_monitor: shape-law ran 41 to 92 ms a write on its growing logs; the finder's answer is now kept per manifest, file, text
test('the cached finder answers as the finder, and a changed manifest is found again', () => {
  const text = 'play(slot 2);\n';
  assert.deepEqual(findInstanceLiteralsCached(text, 'a.cpp', shape), findInstanceLiterals(text, 'a.cpp', shape));
  assert.deepEqual(findInstanceLiteralsCached(text, 'a.cpp', shape).map((f) => f.instance), ['2'], 'a second call, from the cache');
  const wider = normaliseShape({ ...manifest, concepts: { slot: { ...manifest.concepts.slot, count: 1 } } });
  assert.deepEqual(findInstanceLiteralsCached(text, 'a.cpp', wider).map((f) => f.instance), [], 'past the new count of 1: the new manifest is asked, not the cache');
});

test('a literal instance is found by number, ordinal, index and compare', () => {
  assert.deepEqual(hits('play(slot 2);'), ['2']);
  assert.deepEqual(hits('the second slot'), ['2']);
  assert.deepEqual(hits('x = slots[1];'), ['1']);
  assert.deepEqual(hits('if (slotIx == 3) go();'), ['3']);
  assert.deepEqual(hits('for (int i = 0; i < 4; i++) draw(i);'), []);
});

test('an example line, a selector and a declared constant excuse a literal', () => {
  assert.equal(isExampleLine('// seen in: slot 2'), true);
  assert.deepEqual(hits('// example: slot 2'), []);
  assert.deepEqual(hits('activeSlot(slot 2)'), []);
  assert.equal(classify('use kHome', 'slot', shape), 'constant');
});

test('a hand-listed set, one line per instance, is one finding', () => {
  const found = findInstanceLiterals('(slots); x 0; x 1; x 2; x 3', 'a.cpp', shape);
  assert.ok(found.some((f) => f.instance === 'each'));
});

test('a manifest is read from a project and validated; a bad one is handled, never thrown', () => {
  const root = scratchDir('shape-unit');
  assert.equal(readShape(root), null);
  mkdirSync(join(root, 'design'));
  writeFileSync(join(root, 'design/shape.json'), '{ nope');
  assert.match(readShape(root)?.error ?? '', /does not parse/);
  writeFileSync(join(root, 'design/shape.json'), JSON.stringify({ concepts: { slot: { shape: 'many' }, bad: { shape: 'two' } }, exclude: [] }));
  const problems = validateShape(readShape(root));
  assert.equal(problems.length, 2);
  assert.match(problems.join('\n'), /needs its generator/);
  assert.deepEqual(validateShape(null), ['no design/shape.json']);
});

test('addedFindings keeps what an edit adds, and quoteRow names the row', () => {
  const find = (t: string) => findInstanceLiterals(t, 'a.cpp', shape);
  assert.equal(addedFindings('play(slot 2);', 'play(slot 2);\nplay(slot 2);', find).length, 1);
  // KWB-336: the row by its name and shape, never its counts, sources or generator
  assert.match(quoteRow('slot', shape), /"slot" \(many;/);
  assert.doesNotMatch(quoteRow('slot', shape), /"count"|"generator"/);
  assert.match(quoteRow('nope', shape), /has no row/);
});

test('escapeRegExp makes text a RegExp matches literally', () => {
  assert.equal(new RegExp(escapeRegExp('a.b*(c)')).test('a.b*(c)'), true);
  assert.equal(new RegExp(escapeRegExp('a.b')).test('axb'), false);
});

// KWB-341 made "program change" a compound, which names no instance with or without a sense: the lines read "Program Changes",
// a verb after the word, so the control still reads as a role and the sense is what excuses it
test('a sense is blanked whatever its case: the screen\'s own "Program Changes" and a caps "PROGRAM CHANGES" (KWB-next)', () => {
  const s = normaliseShape({ concepts: { program: { shape: 'many', count: 128, generator: 'programId(i)', words: ['program', 'programs'], senses: ['Program Changes'] } }, exclude: [] });
  assert.equal(findInstanceLiterals('PCAVN    Program changes', 'docs/notes.md', normaliseShape({ concepts: { program: { shape: 'many', count: 128, generator: 'programId(i)', words: ['program', 'programs'] } }, exclude: [] })).length, 1, 'with no sense the switch letters read as a role');
  for (const line of ['PCAVN    Program Changes', 'PCAVN    Program changes', 'PCAVN    PROGRAM CHANGES']) {
    assert.deepEqual(findInstanceLiterals(line, 'docs/notes.md', s), [], line);
  }
  assert.equal(findInstanceLiterals('program 5 is loaded', 'docs/notes.md', s).length, 1, 'the concept itself is still found');
});

test('an append to prose is judged on a window: the same findings at the same lines, and the finder never reads the whole old text (KWB-next)', () => {
  const s = normaliseShape({ concepts: { slot: { shape: 'many', count: 4, generator: 'slotId(i)', words: ['slot', 'slots'] } }, exclude: [] });
  const before = Array.from({ length: 2000 }, (_, i) => `- line ${i} of the log, about the work and nothing else.`).join('\n') + '\n';
  const after = `${before}- the reverb sits on slot 2 for now.\n`;
  const read: number[] = [];
  const find = (t: string): ReturnType<typeof findInstanceLiterals> => { read.push(t.length); return findInstanceLiterals(t, 'docs/log.md', s); };
  const whole = addedFindings(before, after, (t) => findInstanceLiterals(t, 'docs/log.md', s));
  const windowed = addedFindings(before, after, find, { window: true });
  assert.deepEqual(windowed.map((f) => [f.line, f.instance]), whole.map((f) => [f.line, f.instance]));
  assert.equal(windowed[0]?.line, 2001);
  assert.ok(Math.max(...read) < before.length / 10, `the finder read ${Math.max(...read)} of ${before.length} characters`);
});

// KWB-next (2026-11-21): an edit in place, mid-document, cost shape-law 52 ms warm on a 51 KB bug log (every python or Edit change to a
// row), the window reaching only appends; now any edit to prose is judged on the changed lines and their context
test('an edit in the middle of prose is judged on a window: the same findings at the same lines, the finder never reading the whole', () => {
  const s = normaliseShape({ concepts: { slot: { shape: 'many', count: 4, generator: 'slotId(i)', words: ['slot', 'slots'] } }, exclude: [] });
  const lines = Array.from({ length: 2000 }, (_, i) => `- line ${i} of the log, about the work and nothing else.`);
  const before = `${lines.join('\n')}\n`;
  const edited = [...lines];
  edited[1000] = '- the reverb sits on slot 2 for now.';
  const after = `${edited.join('\n')}\n`;
  const read: number[] = [];
  const find = (t: string): ReturnType<typeof findInstanceLiterals> => { read.push(t.length); return findInstanceLiterals(t, 'docs/log.md', s); };
  const whole = addedFindings(before, after, (t) => findInstanceLiterals(t, 'docs/log.md', s));
  const windowed = addedFindings(before, after, find, { window: true });
  assert.deepEqual(windowed.map((f) => [f.line, f.instance]), whole.map((f) => [f.line, f.instance]));
  assert.equal(windowed[0]?.line, 1001);
  assert.ok(Math.max(...read) < before.length / 10, `the finder read ${Math.max(...read)} of ${before.length} characters`);
  // the finding taken out again in the middle adds nothing, and an unchanged text adds nothing
  assert.deepEqual(addedFindings(after, before, find, { window: true }), []);
  assert.deepEqual(addedFindings(after, after, find, { window: true }), []);
});
