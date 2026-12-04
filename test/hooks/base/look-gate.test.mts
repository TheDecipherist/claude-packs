// look-gate: a look the branch changed must be proved before it lands. The hook's contract, then its refusals.
import assert from 'node:assert/strict';
import { censusFault } from '../../../packs/base/hooks/lib/look-census.mts';
import { bash } from '../../fixtures/installs.mts';
import { commandCase } from '../command-case.mts';
import { test } from '../../kit-cli.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';

holdsTheContract({
  hook: 'look-gate.mjs',
  dir: () => fixture('base'),
  same: (project) => ({ payload: { hook_event_name: 'PreToolUse', ...bash('git status', project) }, status: 0 }),
  worktree: commandCase('look-gate.mjs'),
});

// KWB-376: the detail census. Every element the picture shows is a row, present in the render; a pass on measures alone is none.
test('look-gate census (KWB-376): no census, a missing icon or display, a type as a number, or plants unseen refuse', () => {
  const rows = { knob: { kind: 'icon', present: true }, lcd: { kind: 'display', present: true }, type: { kind: 'type-name', present: true, shows: 'name' },
    tab: { kind: 'component', present: true, side_by_side: 'out/tab.png' } };
  const plants = { 'icon-missing': 'red', 'display-missing': 'red', 'type-as-number': 'red' };
  assert.equal(censusFault(rows, plants), null);
  assert.match(censusFault(undefined, plants) ?? '', /no detail census/);
  assert.match(censusFault({}, plants) ?? '', /no detail census/);
  assert.match(censusFault({ ...rows, knob: { kind: 'icon', present: false } }, plants) ?? '', /missing from the render: "knob"/);
  assert.match(censusFault({ ...rows, lcd: { kind: 'display' } }, plants) ?? '', /missing from the render: "lcd"/);
  assert.match(censusFault({ ...rows, type: { kind: 'type-name', present: true, shows: 'number' } }, plants) ?? '', /type shown as a number/);
  assert.match(censusFault(rows, { 'icon-missing': 'red' }) ?? '', /not seen red on "display-missing", "type-as-number"/);
  const tab = { kind: 'component', present: true, side_by_side: 'out/tab.png' };
  assert.equal(censusFault({ caption: { kind: 'caption', present: true }, tab }, {}), null, 'a kind with no named plant needs none');
});

// KWB-395: present is not alike. Each kind of component the picture draws is a row with its crop pair, for the user's stop.
test('look-gate census (KWB-395): no component row, or a component with no crop pair, refuses', () => {
  const caption = { kind: 'caption', present: true };
  assert.match(censusFault({ caption }, {}) ?? '', /no component rows/);
  assert.match(censusFault({ caption, tab: { kind: 'component', present: true } }, {}) ?? '', /no crop pair \("side_by_side"\): "tab"/);
  assert.equal(censusFault({ caption, tab: { kind: 'component', present: true, side_by_side: 'out/tab.png' } }, {}), null);
});
