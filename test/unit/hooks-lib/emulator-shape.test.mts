// emulator-shape.mts (KWB-474, KWB-475): the shape of an emulator in source, and a brief asking for one under a project path.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as sample from '../../../packs/base/hooks/lib/emulator-samples.mts';
import { emulatorBrief, emulatorShape, inProjectTools } from '../../../packs/base/hooks/lib/emulator-shape.mts';

test('the planted emulators are read, in Python and C++', () => {
  assert.equal(emulatorShape('tools/m.py', sample.WSP_MACHINE)?.length, 3);
  assert.ok(emulatorShape('tools/s.py', sample.SH4_INTERPRETER));
  assert.ok(emulatorShape('tools/c.cpp', sample.CPP_CORE));
});

test('ordinary code with one part or two is not one', () => {
  for (const text of [sample.LIBRARY_RIG, sample.MIDI_PARSER, sample.COMB_BLOCK, sample.UI_STATE]) assert.equal(emulatorShape('tools/x.py', text), null);
});

test('only a project\'s own tools, tests, scripts and bench are judged', () => {
  assert.ok(inProjectTools('tools/a.py') && inProjectTools('app/tests/a.py') && inProjectTools('bench/a.cpp'));
  assert.ok(!inProjectTools('src/a.py') && !inProjectTools('toolchain/emulators/wsp/tools/a.py') && !inProjectTools('node_modules/x/tools/a.js') && !inProjectTools('.claude/tools/a.mjs'));
});

test('a brief names the sentence that asks for a core under a project path', () => {
  assert.match(emulatorBrief(sample.BRIEF_RED) ?? '', /Extend the WSP machine in tools\/gt_wsp_machine\.py/);
  assert.equal(emulatorBrief(sample.BRIEF_LIBRARY), null);
});
