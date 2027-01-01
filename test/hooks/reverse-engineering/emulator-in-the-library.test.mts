// emulator-in-the-library (KWB-474, KWB-475): an emulator or interpreter is written once, in the reference library, never in a project's tools or tests;
// a brief for one under a project path is refused. The contract, then the shapes (planted red, and the ordinary code that passes).
import { join } from 'node:path';
import * as sample from '../../../packs/base/hooks/lib/emulator-samples.mts';
import { emulatorBrief, emulatorShape } from '../../../packs/base/hooks/lib/emulator-shape.mts';
import { write } from '../../fixtures/installs.mts';
import { assert, hookRun, test } from '../../kit-cli.mts';
import { extraFixture, holdsTheContract } from '../hook-rig.mts';

const reverseEngineeringInstall = (): string => extraFixture('reverse-engineering', ['reverse-engineering', '--config', 'cpp']);

holdsTheContract({
  hook: 'emulator-in-the-library.mjs',
  dir: reverseEngineeringInstall,
  same: (project) => ({ payload: write(join(project, 'tools/gt_wsp_machine.py'), sample.WSP_MACHINE), status: 2 }),
});

test('a planted brief and a planted file are refused through the installed hook, each naming the library\'s folder', () => {
  const dir = reverseEngineeringInstall();
  const file = hookRun(dir, 'emulator-in-the-library.mjs', write(join(dir, 'tools/gt_wsp_machine.py'), sample.WSP_MACHINE));
  assert.equal(file.status, 2);
  assert.match(file.stderr, /toolchain\/emulators\/<FAMILY>/);
  assert.match(file.stderr, /house-tools-live-in-the-library/);
  const brief = hookRun(dir, 'emulator-in-the-library.mjs', { tool_name: 'Agent', tool_input: { description: 'round', prompt: sample.BRIEF_RED } });
  assert.equal(brief.status, 2);
  assert.match(brief.stderr, /toolchain\/emulators/);
  assert.equal(hookRun(dir, 'emulator-in-the-library.mjs', { tool_name: 'Agent', tool_input: { description: 'rig', prompt: sample.BRIEF_RIG } }).status, 0);
});

test('the shape: each emulator is red, each ordinary file passes, and no one part alone is enough', () => {
  for (const [rel, text] of [['a.py', sample.WSP_MACHINE], ['b.py', sample.SH4_INTERPRETER], ['c.cpp', sample.CPP_CORE]] as const) assert.ok(emulatorShape(rel, text), rel);
  for (const [rel, text] of [['a.py', sample.LIBRARY_RIG], ['b.cpp', sample.MIDI_PARSER], ['c.cpp', sample.COMB_BLOCK], ['d.mjs', sample.UI_STATE]] as const) assert.equal(emulatorShape(rel, text), null, rel);
  assert.equal(emulatorShape('e.py', 'for st in prog:\n    pass\n'), null, 'a loop alone');
  assert.equal(emulatorShape('f.py', 'x = OPS[op]\n'), null, 'a table alone');
  assert.equal(emulatorShape('g.txt', sample.WSP_MACHINE), null, 'not a code file');
});

test('a brief: building or extending under a project path is red; the library\'s folder, a rig and plain work pass', () => {
  assert.ok(emulatorBrief(sample.BRIEF_RED));
  assert.ok(emulatorBrief(sample.BRIEF_RED_2));
  assert.ok(emulatorBrief('Build the SH-4 emulator in tools/sh4/ and run it on the dump.'));
  assert.ok(emulatorBrief('Then build an emulator under tests/build/ for the chip.'), 'a real build verb next to a build folder stays red');
  // KWB-501: `build` as a path segment is not the verb
  // KWB-697: a tool invoked by its path is not where the core is written
  const invoked = [sample.BRIEF_BUILDQ, 'Build the core by running `python3 tools/build_wsp.py`.',
    'Extend the core, then python3 -I tests/check.py.'];
  for (const ok of invoked) assert.equal(emulatorBrief(ok), null, ok);
  assert.ok(emulatorBrief('Write the core in tools/core/cpu.cpp, then run `node .claude/tools/buildq.mjs ninja`.'));
  for (const ok of [sample.BRIEF_PROBE_RUN, sample.BRIEF_PROBE_RUN_2]) assert.equal(emulatorBrief(ok), null, ok);
  for (const ok of [sample.BRIEF_LIBRARY, sample.BRIEF_RIG, sample.BRIEF_PLAIN, 'Run the sh4a emulator over tools/boot.bin and list the writes.']) assert.equal(emulatorBrief(ok), null, ok);
});
