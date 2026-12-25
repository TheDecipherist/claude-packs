// shape-cites.mts: text that quotes, cites or encodes an instance names none in logic (KWB-490); the bare forms stay refused.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findInstanceLiterals } from '../../../packs/base/hooks/lib/shape.mts';
import { normaliseShape } from '../../../packs/base/hooks/lib/shape-model.mts';

const shape = normaliseShape({ concepts: {
  chip: { shape: 'many', count: 2, generator: 'chipId(i)', words: ['chip', 'chips'] },
  scene: { shape: 'many', count: 2, generator: 'sceneId(i)', words: ['scene', 'scenes'] },
} });
const found = (text: string, file: string, only: 'brief' | null = null): string[] => findInstanceLiterals(text, file, shape, { only }).map((f) => `${f.concept}:${f.instance}`);

test('KWB-490 shape 1: a report that quotes the words a refusal objected to names no instance', () => {
  assert.deepEqual(found('The hook refused "chip 2" in my report.', 'report.md'), []);
  assert.deepEqual(found('shape-law objected to "the second chip" twice.', 'journal.md'), []);
  assert.deepEqual(found('The refusal quoted the text "scene 1 and scene 2".', 'bugs.md'), []);
  assert.deepEqual(found('Drive chip 2 and check it.', 'report.md'), ['chip:2'], 'the bare form stays refused');
  assert.deepEqual(found('Drive "chip 2" and check it.', 'report.md'), ['chip:2'], 'a quote with no cue before it stays refused');
});

test('KWB-490 shape 2: a code comment giving a register value encoding names no instance', () => {
  assert.deepEqual(found('// 1 for the first chip, 2 for the second, 3 for both', 'regs.cpp'), []);
  assert.deepEqual(found('# 0 = chip 1 only, 1 = chip 2 only, 2 = both', 'regs.py'), []);
  assert.deepEqual(found('// a bit per scene, from bit 0: scene 1 is bit 0', 'regs.cpp'), []);
  assert.deepEqual(found('// drive the second chip.', 'regs.cpp'), ['chip:2'], 'a comment that is not an encoding stays refused');
  assert.deepEqual(found('1 for the first chip, 2 for the second', 'brief.md', 'brief'), ['chip:1'], 'in a brief it is an instruction');
});

test('KWB-490 shape 3: the Data List value names quoted in a report name no instance', () => {
  assert.deepEqual(found('The Data List prints the values "Scene 1" and "Scene 2".', 'report.md'), []);
  assert.deepEqual(found('Its value names are "Scene 1" and "Scene 2".', 'report.md'), []);
  assert.deepEqual(found('Print the values "Scene 1" and "Scene 2".', 'report.md'), ['scene:1', 'scene:2']);
});

test('KWB-490 shape 4: a quoted command and the argument read from it name no instance', () => {
  assert.deepEqual(found('Ran `unit_session.py --chip 2 --note 60` against the unit.', 'report.md'), []);
  assert.deepEqual(found('Its chip argument "chip 2" is the second tone generator.', 'report.md'), []);
  assert.deepEqual(found('Use `chip 2` for the test.', 'report.md'), ['chip:2'], 'a backtick span with no command or cue stays refused');
});

test('KWB-490 shape 5: a verbatim quote of the owner\'s manual in a code comment names no instance', () => {
  assert.deepEqual(found('// [MAN] "Layer 1 plays chip 2 first"', 'x.cpp'), []);
  assert.deepEqual(found('// the manual says "scene 1 is the left one"', 'x.cpp'), []);
  assert.deepEqual(found('// scene 1 is the left one', 'x.cpp'), ['scene:1'], 'the comment without the quote stays refused');
  assert.deepEqual(found('const s = "the manual scene 1";\nplay(chip 2);', 'x.cpp'), ['chip:2'], 'code is not read as a comment');
});
