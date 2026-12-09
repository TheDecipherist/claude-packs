// look-gate: a look the branch changed must be proved before it lands. The hook's contract, then its refusals.
import assert from 'node:assert/strict';
import { statesFault, STATES } from '../../../packs/base/hooks/lib/look-states.mts';
import { censusFault } from '../../../packs/base/hooks/lib/look-census.mts';
import { frameFault, FRAME } from '../../../packs/base/hooks/lib/look-frame.mts';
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

// KWB-423: the app's own states. A pass on a staged state alone is none; the fresh-open and every factory preset's state each pass the four rows.
test('look-gate states (KWB-423): a staged state alone, a missing fresh-open, a failing or partial preset set, or an unseen plant refuse', () => {
  const { states, states_plants: plants } = STATES;
  assert.equal(statesFault(states, plants), null);
  assert.match(statesFault(undefined, plants) ?? '', /no "states"/);
  assert.match(statesFault({ staged: states['fresh-open'] }, plants) ?? '', /not "fresh-open", "factory-presets"/);
  assert.match(statesFault({ 'factory-presets': states['factory-presets'] }, plants) ?? '', /not "fresh-open"/);
  assert.match(statesFault({ ...states, 'fresh-open': { ...states['fresh-open'], units: 'fail' } }, plants) ?? '', /"fresh-open" does not pass "units"/);
  assert.match(statesFault({ ...states, 'factory-presets': { ...states['factory-presets'], overlap: 'fail' } }, plants) ?? '', /"factory-presets" does not pass "overlap"/);
  assert.match(statesFault({ ...states, 'factory-presets': { ...states['factory-presets'], checked: 3 } }, plants) ?? '', /checked 3 of 12/);
  assert.match(statesFault({ ...states, 'factory-presets': { ...states['factory-presets'], checked: 0, total: 0 } }, plants) ?? '', /checked 0 of 0/);
  assert.match(statesFault(states, {}) ?? '', /not seen red on "staged-state-only"/);
  assert.equal(statesFault({ ...states, staged: { census: 'pass' } }, plants), null, 'a staged state may be added');
});

// KWB-433: the page's work. An edit layer passed its look while every write re-dimmed every control and a load laid each page out per control.
test('look-gate frame (KWB-433): idle repaints, a slow or all-touching edit, a slow or per-control load, missing rows or an unseen plant refuse', () => {
  const { frame: f, frame_plants: plants } = FRAME;
  assert.equal(frameFault(f, plants), null);
  assert.match(frameFault(undefined, plants) ?? '', /no "frame" rows/);
  assert.match(frameFault({ ...f, idle: {} }, plants) ?? '', /no "idle" row/);
  assert.match(frameFault({ ...f, idle: { repaints: 30 } }, plants) ?? '', /repaints 30 times while nothing moves/);
  assert.match(frameFault({ ...f, edit: undefined }, plants) ?? '', /no "edit" row/);
  assert.match(frameFault({ ...f, edit: { p99_ms: 3 } }, plants) ?? '', /"edit" lacks "budget_ms", "updated", "governed"/);
  assert.match(frameFault({ ...f, edit: { ...f.edit, p99_ms: 65.8 } }, plants) ?? '', /one edit takes 65.8 ms at p99, over its budget of 8 ms/);
  assert.match(frameFault({ ...f, edit: { ...f.edit, updated: 1659 } }, plants) ?? '', /one edit did 1659 updated where 4 governed/);
  assert.match(frameFault({ ...f, load: { ...f.load, layouts: 54 } }, plants) ?? '', /one load did 54 layouts where 10 pages/);
  assert.match(frameFault({ ...f, load: { ...f.load, p99_ms: 666 } }, plants) ?? '', /one load takes 666 ms/);
  assert.match(frameFault(f, {}) ?? '', /not seen red on "update-all"/);
});
