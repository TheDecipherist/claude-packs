// The mock-up studio's prompts (KWB-525): one main style prompt, the header and hard rules shared by every page, the tabs, main and
// footer of each page; assembled in that order; every version kept. A section edit changes only that section; the built-in checks
// pass the census-made seed once its colours are measured, and each planted fault of the CS6x rounds is refused.
import { assert, test } from '../../kit-cli.mts';
import { buildModel } from '../../../packs/audio-core/tools/lib/mockup-model.mts';
import { assemble, editPrompt, history, savePart, seedParts } from '../../../packs/audio-core/tools/lib/mockup-prompts.mts';
import { builtinChecks } from '../../../packs/audio-core/tools/lib/mockup-checks.mts';
import { CENSUS, PAGES, PARAMS, SHAPE } from './mockup-rig.mts';

const model = buildModel({ census: CENSUS, pages: PAGES, shape: SHAPE, params: PARAMS });
const VARS = { synth: 'TESTSYNTH', maker: 'THE MAKER' };
const seeded = () => {
  const parts = seedParts(model, VARS, '2026-12-26T00:00:00Z');
  const style = history(parts, null, 'style').at(-1)?.text ?? '';
  savePart(parts, null, 'style', `${style}\n- The page is a light silver (#C4C4C7).`, 'colours measured', '2026-12-26T00:01:00Z');
  return parts;
};
const page = (name: string) => model.pages.find((p) => p.name === name) ?? assert.fail(name);
const faultsOf = (text: string, name = 'VOICE SOUND', part: 'main' | 'rules' = 'main') => {
  const parts = seeded();
  savePart(parts, name, part, text, 'plant', '2026-12-26T00:02:00Z');
  return builtinChecks({ pieces: assemble(parts, name, VARS).pieces, page: page(name), model, exempt: [], maxLabel: 14, synth: 'TESTSYNTH' });
};

test('the seed is written from the census: sections quoted, labels quoted, a long choice a value box showing its start', () => {
  const main = assemble(seeded(), 'VOICE SOUND', VARS).pieces.find((p) => p.part === 'main')?.text ?? '';
  for (const want of ['"FLT Type"', '"CUTOFF"', '"RESO"', 'value box "TYPE" showing "LPF24A"', '"thru", "ins1", "ins2"']) assert.ok(main.includes(want), `${want} in\n${main}`);
  const tabs = assemble(seeded(), 'VOICE COMMON', VARS).pieces.find((p) => p.part === 'tabs')?.text ?? '';
  assert.match(tabs, /EXACTLY TWO tabs/);
  assert.match(tabs, /"SOUND", "COMMON"/);
});

test('the parts assemble in order: style, header, tabs, main, footer, rules', () => {
  const pieces = assemble(seeded(), 'VOICE SOUND', VARS).pieces.map((p) => p.part);
  assert.deepEqual(pieces, ['style', 'header', 'tabs', 'main', 'rules'], 'an empty footer is left out');
});

test('a section edit changes only that section, on that page; a shared part changes it on every page; every version is kept', () => {
  const parts = seeded();
  const before = { sound: assemble(parts, 'VOICE SOUND', VARS).pieces, common: assemble(parts, 'VOICE COMMON', VARS).text };
  assert.equal(savePart(parts, 'VOICE SOUND', 'main', 'THE PAGE: ONE section "FLT Type" with ONE knob "CUTOFF".', 'smaller', '2026-12-26T01:00:00Z'), true);
  const after = assemble(parts, 'VOICE SOUND', VARS).pieces;
  for (const [i, p] of after.entries()) assert.equal(p.text === before.sound[i]?.text, p.part !== 'main', `${p.part} changed: ${p.part !== 'main' ? 'no' : 'yes'}`);
  assert.equal(assemble(parts, 'VOICE COMMON', VARS).text, before.common, 'another page is untouched');
  assert.equal(history(parts, 'VOICE SOUND', 'main').length, 2);
  assert.equal(savePart(parts, 'VOICE SOUND', 'main', 'THE PAGE: ONE section "FLT Type" with ONE knob "CUTOFF".', 'same', '2026-12-26T01:01:00Z'), false, 'an unchanged text is no new version');
  savePart(parts, null, 'header', 'THE TOP BAR: "TESTSYNTH" and "by THE MAKER".', 'shorter', '2026-12-26T01:02:00Z');
  for (const name of ['VOICE SOUND', 'VOICE COMMON']) assert.equal(assemble(parts, name, VARS).pieces.find((p) => p.part === 'header')?.text, 'THE TOP BAR: "TESTSYNTH" and "by THE MAKER".');
});

test('the seed passes the built-in checks once a colour is measured; the unmeasured seed is refused for it', () => {
  const parts = seeded();
  for (const p of model.pages) assert.deepEqual(builtinChecks({ pieces: assemble(parts, p.name, VARS).pieces, page: p, model, exempt: [], maxLabel: 14, synth: 'TESTSYNTH' }), [], p.name);
  const raw = seedParts(model, VARS, '2026-12-26T00:00:00Z');
  const faults = builtinChecks({ pieces: assemble(raw, 'VOICE SOUND', VARS).pieces, page: page('VOICE SOUND'), model, exempt: [], maxLabel: 14, synth: 'TESTSYNTH' });
  assert.deepEqual(faults.map((f) => f.check), ['colours']);
});

const MAIN = '- "FLT Type": ONE row of EXACTLY THREE controls: knob "CUTOFF", knob "RESO", value box "TYPE" showing "LPF24A".\n- "ELEMENT ON/OFF": key "ON".\n- "OSC Out": knob "LEVEL", keys "thru", "ins1", "ins2" with "INSERTION" under them.';
test('each planted fault is refused by its own check, and the clean page passes', () => {
  assert.deepEqual(faultsOf(MAIN), []);
  const plants: [string, string][] = [
    ['invented-label', MAIN.replace('knob "LEVEL"', 'knob "LEVEL", knob "Super Morph"')],
    ['repeated-label', MAIN.replace('knob "RESO"', 'knob "RESO", knob "CUTOFF"')],
    ['value-box', MAIN.replace(' showing "LPF24A"', '')],
    ['gloss', MAIN.replace('knob "RESO"', 'knob "RESO" (the resonance)')],
    ['arrows', MAIN.replace('knob "RESO"', 'knob "RESO" with an arrow pointing down at it')],
    ['missing-control', MAIN.replace('knob "RESO", ', '')],
    ['dash', MAIN.replace('knob "RESO"', 'knob "RESO" \u2014 large')],
    ['negation', MAIN.replace('key "ON"', 'key "ON" and NO lamp')],
    ['uncounted-row', `${MAIN}\n- "QED Level": knobs in TWO rows.`],
    ['full-name', MAIN.replace('knob "CUTOFF"', 'knob "Filter Cutoff Frequency"')],
  ];
  for (const [check, text] of plants) assert.ok(faultsOf(text).some((f) => f.check === check), `${check}: ${JSON.stringify(faultsOf(text))}`);
});

test('the hard rules may name arrows and NO; the description may not', () => {
  assert.deepEqual(faultsOf('HARD RULES: there are no dropdowns, NO arrows and no callouts.', 'VOICE SOUND', 'rules').filter((f) => f.check === 'arrows' || f.check === 'negation'), []);
});

test('an edit-a-picture prompt names ONE section and keeps everything else pixel for pixel', () => {
  const text = editPrompt('FLT Type', 'The three knobs are each a little larger.');
  assert.match(text, /Change ONLY the section headed "FLT Type"/);
  assert.match(text, /pixel for pixel/);
  assert.match(text, /no hue shift/);
  const ok = builtinChecks({ pieces: [{ part: 'edit', text }], page: page('VOICE SOUND'), model, exempt: [], maxLabel: 14, synth: 'TESTSYNTH', edit: true });
  assert.deepEqual(ok, []);
  const loose = builtinChecks({ pieces: [{ part: 'edit', text: 'Make the page nicer.' }], page: page('VOICE SOUND'), model, exempt: [], maxLabel: 14, synth: 'TESTSYNTH', edit: true });
  assert.ok(loose.some((f) => f.check === 'edit-scope'));
});

test('a section and its one control may share a name, and a kind with a note in parentheses seeds no gloss (the CS6x probe)', () => {
  const census = CENSUS.replace('| Level | LFO | knob | 0-127 | LFO LEVEL | 64 | [MAN p.50] |', '| Element LFO Wave | Element LFO Wave | choice | saw, tri, squ | WAVE | tri | [MAN p.50] |\n| Clip Meter | Element LFO Wave | meter (read-only) | 0-127 | METER | 0 | [MAN p.50] |');
  const m = buildModel({ census, pages: PAGES.replace('| VOICE COMMON | LFO > Level |', '| VOICE COMMON | Element LFO Wave: Element LFO Wave; Clip Meter |'), shape: null, params: null });
  const parts = seedParts(m, VARS, '2026-12-26T00:00:00Z');
  savePart(parts, null, 'style', 'colours #C4C4C7', 'c', '2026-12-26T00:01:00Z');
  const common = m.pages.find((p) => p.name === 'VOICE COMMON') ?? assert.fail('no page');
  assert.deepEqual(builtinChecks({ pieces: assemble(parts, 'VOICE COMMON', VARS).pieces, page: common, model: m, exempt: [], maxLabel: 14, synth: 'TESTSYNTH' }), []);
});
