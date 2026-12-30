// KWB-629: the refusals vsynthgt marked wrong, replayed. A type, format or machine name before a concept's word, a quoted mention in
// prose, a file name in a comment and a subtraction are no instance; a role ("the PAD slot"), a number and an ordinal still are.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findInstanceLiterals, normaliseShape } from '../../../packs/base/hooks/lib/shape.mts';

const many = (count: number, extra: Record<string, unknown> = {}): Record<string, unknown> => ({ shape: 'many', count, generator: 'idOf(i)', ...extra });
const shape = normaliseShape({ concepts: {
  tone: many(2, { senses: ['GT tone', 'GT tones'] }), patch: many(512), phrase: many(128), oscillator: many(2), envelope: many(13), slot: many(4),
} });
const named = (text: string, file: string): string[] => findInstanceLiterals(text, file, shape).map((f) => `${f.concept} ${f.instance}`);
const BRIEF = 'the agent brief';

const WRONG: readonly (readonly [string, string, string])[] = [
  ['87923abb', 'Waves under it: an XT patch keeps the factory wave for its number.', BRIEF],
  ['ced430ce', '- B-3162 (read on work/x) the box of the GT patch is not measured', 'bugs.md'],
  ['d146e25d', 'the loop of the PCM phrase follows the tempo', BRIEF],
  ['76b21c02', 'the PCM oscillator starts again at the loop', BRIEF],
  ['bb1dacff', 'brief-guard and shape-law read the same word in another sense as a concept instance: "XT patch" (the XT\'s record format), "GT patch", "PCM phrase", "PCM oscillator", "phrase2"', BRIEF],
  ['3934c184', '// early pass for the loop\'s end at 90 BPM, a meter fault, out/scratch/sync/phrase2.txt): the loop\'s length', 'tests/a.cpp'],
  ['dedf4eaf', 'return first == envelope.end() ? none : some (static_cast<std::size_t> (first - envelope.begin()));', 'tests/meter.cpp'],
];
for (const [id, line, file] of WRONG) {
  test(`KWB-629: refusal ${id} is no instance`, () => assert.deepEqual(named(line, file), []));
}

test('KWB-629: what was right to refuse still is', () => {
  assert.deepEqual(named('the PAD slot is too quiet', BRIEF), ['slot PAD']);
  assert.deepEqual(named('play phrase 2 again', BRIEF), ['phrase 2']);
  assert.deepEqual(named('the second oscillator drifts', BRIEF), ['oscillator 2']);
  assert.deepEqual(named('x = firstSlot + second_slot;', 'a.cpp').length > 0, true);
  assert.deepEqual(named('load("slot 2");', 'a.cpp'), ['slot 2'], 'a short key in code');
  assert.deepEqual(named('Drive "slot 2" and check it.', BRIEF), ['slot 2'], 'a quote with no cue before it (KWB-490)');
  assert.deepEqual(named('{ "label": "PAD slot" }', 'spec.json'), ['slot PAD'], 'data is not prose');
  const typed = normaliseShape({ types: ['XT'], concepts: { patch: many(512) } });
  assert.deepEqual(findInstanceLiterals('the XT patch keeps its wave', BRIEF, typed), [], 'a name the manifest lists as a type');
});
