// packs/audio-core/hooks/lib/maker-names.mts: the makers' names a product never prints (KWB-552), read by census-first and the mock-up
// studio. A maker is found by whole word in any case; a maker's everyday-word name is never in the list; a project adds and allows.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAKERS, makerFault, makerGuardOf, makersIn, promptText } from '../../../packs/audio-core/hooks/lib/maker-names.mts';

test('a maker is found by whole word, in any case, once, the longest form first', () => {
  assert.deepEqual(makersIn('the YAMAHA panel, a yamaha knob'), ['YAMAHA']);
  assert.deepEqual(makersIn('a Sequential Circuits Prophet'), ['Sequential Circuits']);
  assert.deepEqual(makersIn('Yamahas, unyamaha, korgs'), []);
  assert.deepEqual(makersIn('a Yamaha-style panel, Korg-like keys'), ['Yamaha', 'Korg']);
});

test('everyday words are never refused: sequential steps, access, boss, nord, vox', () => {
  assert.deepEqual(makersIn('sequential steps; access the menu; the boss; nord west; vox humana; linn'), []);
  for (const word of ['Access', 'Boss', 'Nord', 'Vox', 'Sequential', 'Linn', 'EMS']) assert.ok(!MAKERS.includes(word), word);
});

test('a project adds a maker and lets a declared word through', () => {
  const guard = makerGuardOf({ makers: { extra: ['Acme Audio'], allow: ['Rhodes'] } });
  assert.deepEqual(makersIn('an Acme Audio unit, a Rhodes tine', guard), ['Acme Audio']);
  assert.deepEqual(makerGuardOf(null), { extra: [], allow: [] });
});

test('a prompt is judged as a model reads it: notes and comments aside', () => {
  assert.equal(promptText('a\n> a Roland note\n<!-- Korg -->b'), 'a\nb');
  assert.match(makerFault('Draw a Moog-style panel.') ?? '', /names a maker \("Moog"\)/);
  assert.equal(makerFault('Draw "CUTOFF".\n> no Moog logo, the user said'), null);
});
