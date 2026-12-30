// app-proof's follows and controls reports also judge: one load function behind every patch-change entry (KWB-505), a double click
// that returns the parameter's default (KWB-509), a picture that follows its parameter (KWB-510). Each is judged when the report holds
// it, and owed when the layout says so; a report without the keys still passes where the layout does not owe them.
import assert from 'node:assert/strict';
import { PASSING, proofFault, proofsOf } from '../../../packs/synth-creator/hooks/lib/app-proof-report.mts';
import type { Proof } from '../../../packs/synth-creator/hooks/lib/app-proof-report.mts';
import { test } from '../../kit-cli.mts';

const FOLDERS = { audio: { path: 'src/audio' }, app: { path: 'src/app' }, model: { path: 'src/model' }, params: { path: 'src/params' }, panel: { path: 'panel' } };
// each case judges one part: the parts it does not name are turned off, since every part is owed by default (KWB-626)
const PARTS: Record<string, Record<string, boolean>> = { follows: { entries: false, pictures: false }, controls: { reset: false, display: false } };
const owing = (name: string, owes: Record<string, boolean>, alone = true): Proof => {
  const p = proofsOf({ folders: FOLDERS, concepts: {}, appProof: { [name]: alone ? { ...PARTS[name], ...owes } : owes } }).find((x) => x.name === name);
  assert.ok(p, name);
  return p;
};
const judge = (p: Proof, report: Record<string, unknown>): string => proofFault(p, { code: 'k', verdict: 'pass', ...report }, 'k') ?? '';
const without = (o: Record<string, unknown>, ...keys: string[]): Record<string, unknown> => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

// the follows report without the parts these cases add (PASSING holds every part, owed by default since KWB-626)
const FOLLOWS = Object.fromEntries(Object.entries(PASSING['follows'] ?? {}).filter(([k]) => !['entries', 'step', 'pictures'].includes(k)).map(([k, v]) => [k, k === 'plants' ? { unfollowed: 'red' } : v]));
const ENTRIES = { header: { via: 'loadPatch' }, keys: { via: 'loadPatch' }, browser: { via: 'loadPatch' }, 'program-change': { via: 'loadPatch' } };
const STEP = { place: 'remembered', bank_kept: true };
const WITH_ENTRIES = { ...FOLLOWS, entries: ENTRIES, step: STEP, plants: { unfollowed: 'red', 'second-path': 'red', 'guessed-place': 'red' } };

test('app-proof follows (KWB-505): every patch-change entry loads through one function, and a step moves from the remembered place', () => {
  const p = owing('follows', { entries: true });
  assert.equal(judge(p, WITH_ENTRIES), '');
  assert.match(judge(p, FOLLOWS), /no "entries".*none: \[deferred\] why/, 'owed by the layout and absent');
  assert.equal(judge(p, { ...FOLLOWS, entries: 'none: [deferred] the unit has one patch' }), '', 'a unit with no patch change says so');
  assert.match(judge(p, { ...FOLLOWS, entries: 'none' }), /must read "none: \[gap\|deferred\] why"/);
  assert.match(judge(p, { ...WITH_ENTRIES, entries: { ...ENTRIES, header: { via: 'loadFromFactoryList' } } }), /do not share one load.*"loadFromFactoryList", "loadPatch"/);
  assert.match(judge(p, { ...WITH_ENTRIES, entries: { ...ENTRIES, keys: {} } }), /"keys" names no function/);
  assert.match(judge(p, { ...WITH_ENTRIES, entries: { header: { via: 'loadPatch' } } }), /fewer than two/);
  assert.match(judge(p, { ...WITH_ENTRIES, step: { ...STEP, place: 'program-number' } }), /remembered place of the last load/);
  assert.match(judge(p, { ...WITH_ENTRIES, step: { ...STEP, bank_kept: false } }), /left that bank/);
  assert.match(judge(p, { ...WITH_ENTRIES, plants: { unfollowed: 'red', 'guessed-place': 'red' } }), /not seen red on "second-path"/);
  assert.equal(judge(owing('follows', { entries: false, pictures: false }), FOLLOWS), '', 'a layout that turns them off: a report without the keys passes');
  assert.match(judge(owing('follows', {}, false), FOLLOWS), /no "entries".*layout owes it/, 'owed by default (KWB-626): a layout that says nothing owes the entries');
  assert.match(judge(owing('follows', { entries: false }), { ...WITH_ENTRIES, entries: { ...ENTRIES, header: { via: 'other' } } }), /do not share one load/, 'a report that holds the key is judged even where it is not owed');
});

const TEMPLATES = { knob: { fresh: true, live: true, held: true, reset: 'default' }, switch: { fresh: true, live: false, reset: 'default' } };
const CONTROLS = { ...PASSING['controls'], display: undefined, templates: TEMPLATES, plants: { 'unhooked-control': 'red', 'reset-to-bound-value': 'red' } };
test('app-proof controls (KWB-509): a double click on a control moved off its default gives the parameter\'s default, never the bound value', () => {
  const p = owing('controls', { reset: true });
  assert.equal(judge(p, CONTROLS), '');
  assert.match(judge(p, { ...CONTROLS, templates: { knob: { fresh: true, live: true, held: true } } }), /no template walked a double click/);
  assert.match(judge(p, { ...CONTROLS, templates: { ...TEMPLATES, knob: { ...TEMPLATES.knob, reset: 'bound-value' } } }), /double click on "knob".*bound or last loaded/);
  assert.match(judge(p, { ...CONTROLS, plants: { 'unhooked-control': 'red' } }), /not seen red on "reset-to-bound-value"/);
  assert.equal(judge(owing('controls', {}), PASSING['controls'] ?? {}), '', 'not owed, not walked: passes');
});

const PICTURES = { 'routing diagram': { parameter: 'routing', changed: true }, 'scene card': { parameter: 'scene', changed: true } };
const WITH_PICTURES = { ...FOLLOWS, pictures: PICTURES, plants: { unfollowed: 'red', 'static-picture': 'red' } };
test('app-proof follows (KWB-510): a drawn picture of a parameter changes when the parameter is moved through its real input', () => {
  const p = owing('follows', { pictures: true });
  assert.equal(judge(p, WITH_PICTURES), '');
  assert.match(judge(p, FOLLOWS), /no "pictures"/);
  assert.match(judge(p, { ...WITH_PICTURES, pictures: { ...PICTURES, 'routing diagram': { parameter: 'routing', changed: false } } }), /picture "routing diagram" did not change/);
  assert.match(judge(p, { ...WITH_PICTURES, pictures: {} }), /lists no drawn picture/);
  assert.match(judge(p, { ...WITH_PICTURES, plants: { unfollowed: 'red' } }), /not seen red on "static-picture"/);
  assert.equal(judge(owing('follows', { pictures: false }), without(WITH_PICTURES, 'pictures')), '', 'turned off: passes');
  assert.match(judge(owing('follows', { entries: false }, false), without(WITH_PICTURES, 'pictures')), /no "pictures"/, 'owed by default (KWB-626)');
});
