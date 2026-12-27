// The mock-up studio's data model (KWB-525): per page, per section, every control with its label, range, start value, source,
// mapped or not and its instance count, read from the project's census, page map, shape and params. On the CS6x's own census
// (when this machine has it) every page's control count equals its entries in pages.md, and no entry is left unresolved.
import { homedir } from 'node:os';
import { assert, existsSync, join, readFileSync, test } from '../../kit-cli.mts';
import { buildModel } from '../../../packs/audio-core/tools/lib/mockup-model.mts';
import { CENSUS, PAGES, PARAMS, SHAPE } from './mockup-rig.mts';

const model = buildModel({ census: CENSUS, pages: PAGES, shape: SHAPE, params: PARAMS });

test('the pages are the page map\'s, in order, the HEADER kept apart as the frame every page carries', () => {
  assert.deepEqual(model.pages.map((p) => p.name), ['VOICE SOUND', 'VOICE COMMON']);
  assert.deepEqual(model.pages.map((p) => p.controls), [6, 3]);
  assert.deepEqual(model.header.map((c) => c.label), ['Master Volume', 'PANEL']);
  assert.deepEqual(model.unknown, []);
  assert.deepEqual(model.unplaced, []);
});

test('a page\'s mode and tab come from the census table its name starts with', () => {
  const sound = model.pages[0];
  assert.equal(sound?.mode, 'VOICE');
  assert.equal(sound?.tab, 'SOUND');
  assert.deepEqual(sound?.sections.map((s) => s.name), ['FLT Type', 'ELEMENT ON/OFF', 'OSC Out']);
});

test('each control carries its label, range, start, source and whether a parameter maps it', () => {
  const flt = model.pages[0]?.sections[0];
  const cutoff = flt?.controls[0];
  assert.equal(cutoff?.label, 'CUTOFF');
  assert.equal(cutoff?.start, '127');
  assert.equal(cutoff?.source, '[MAN p.40]');
  assert.equal(cutoff?.mapped, true);
  assert.equal(flt?.controls[1]?.mapped, false, 'RESO: params.csv has no row for it');
  const bare = buildModel({ census: CENSUS, pages: PAGES, shape: null, params: null });
  assert.equal(bare.pages[0]?.sections[0]?.controls[0]?.mapped, null, 'no params file: mapped is unknown, never guessed');
});

test('a section whose name holds a many concept\'s word carries its instance count from the shape', () => {
  const sw = model.pages[0]?.sections[1];
  assert.deepEqual(sw?.instances, { concept: 'element', count: 4 });
  assert.equal(model.pages[0]?.sections[0]?.instances, null);
});

test('an entry the census lacks is reported with its page, and a census row on no page is unplaced', () => {
  const m = buildModel({ census: CENSUS, pages: PAGES.replace('Voice Name', 'Voice Nme'), shape: null, params: null });
  assert.deepEqual(m.unknown, [{ page: 'VOICE COMMON', entry: 'GEN Name > Voice Nme' }]);
  assert.deepEqual(m.unplaced.map((c) => c.name), ['Voice Name']);
});

const CS6X = process.env['MOCKUP_CS6X_EDITOR'] ?? join(homedir(), 'projects/cs6x/.claude/worktrees/edit-v5/docs/editor');
test('on the CS6x census every page holds exactly its pages.md entries, none unresolved', { skip: !existsSync(`${CS6X}/census.md`) && 'the CS6x project is not on this machine' }, () => {
  const pages = readFileSync(`${CS6X}/pages.md`, 'utf8');
  const m = buildModel({ census: readFileSync(`${CS6X}/census.md`, 'utf8'), pages, shape: null, params: null });
  const want = new Map<string, number>();
  for (const line of pages.slice(pages.indexOf('<!-- map:start -->')).split('\n')) {
    const hit = /^\| (.+?) \| (.+?): (.*) \|$/.exec(line);
    if (!hit || hit[1] === 'page') continue;
    want.set(hit[1] ?? '', (want.get(hit[1] ?? '') ?? 0) + (hit[3] ?? '').split(';').filter((s) => s.trim()).length);
  }
  assert.deepEqual(m.unknown, []);
  const got = new Map(m.pages.map((p) => [p.name, p.controls]));
  got.set('HEADER', m.header.length);
  assert.deepEqual(Object.fromEntries(got), Object.fromEntries(want));
  assert.ok(m.pages.length >= 25, `${m.pages.length} pages`);
});
