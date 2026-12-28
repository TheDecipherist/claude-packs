// speed-plan-first: no engine source before the speed plan gives every part of the machine its fate in the plug-in (KWB-560).
// The hook's contract (its selftest plants every fault and wants it refused for its reason), then the plan's reader, judged directly.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { FATES, fateOf, planFaults, planOf } from '../../../packs/audio-core/hooks/lib/speed-plan-judge.mts';
import { write } from '../../fixtures/installs.mts';
import { test } from '../../kit-cli.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';

holdsTheContract({
  hook: 'speed-plan-first.mjs',
  dir: () => fixture('audio-core'),
  same: (project) => ({ payload: write(join(project, 'src/audio/Voice.cpp'), '// voice\n'), status: 2 }),
});

const PLAN = '| Part | On the machine | In the plug-in | Why | Notes |\n|:--|--|--|--|--|\n'
  + '| **MIDI THRU** | DIN jack | `not built` | the host routes MIDI | |\n| Ribbon | strip | value only: CC 16 | patches route it | x |\n';

test('speed-plan-first: a fate is the start of its cell, "not built" read before "built"', () => {
  assert.equal(fateOf('not built'), 'not built');
  assert.equal(fateOf('`Built` as two extra output buses'), 'built');
  assert.equal(fateOf('value only: MIDI CC 16'), 'value only');
  assert.equal(fateOf('On demand; only while shown'), 'on demand');
  for (const bad of ['', 'maybe', 'skip', 'builtin', 'not', 'stubbed out']) assert.equal(fateOf(bad), null, bad);
  assert.deepEqual([...FATES], ['built', 'not built', 'value only', 'stub', 'on demand']);
});

test('speed-plan-first: the plan is read with extra columns, marks and any letter case', () => {
  const { rows, problem } = planOf(PLAN);
  assert.equal(problem, null);
  assert.deepEqual(rows.map((r) => [r.part, r.fate]), [['MIDI THRU', 'not built'], ['Ribbon', 'value only: CC 16']]);
  assert.deepEqual(planFaults(PLAN), []);
});

test('speed-plan-first: each fault names its row', () => {
  assert.match(planFaults('nothing here\n').join('\n'), /no table with the columns/);
  assert.match(planFaults(PLAN.replace('`not built`', 'later')).join('\n'), /MIDI THRU \(line 3\): "later" is no fate/);
  assert.match(planFaults(PLAN.replace('the host routes MIDI', '-')).join('\n'), /MIDI THRU \(line 3\): no why/);
  assert.match(planFaults(`${PLAN}| ribbon | again | built | twice |\n`).join('\n'), /listed twice \(lines 4 and 5\)/);
});
