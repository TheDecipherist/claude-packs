// 0.10.0 (STEP 3 item 3), on the per-version manifest (typescript order W5.4): synth-creator is everything the kit installed before
// configurations, unchanged for Stellix and Sub37. test/fixtures/noop/<project>/before/ is that project's own install state
// (layout.json, settings.json, the lock and CLAUDE.md, copied 2026-11-03), expected/ is what the 0.9.15 kit's `update` made of it.
// (W8.1, 2.0.0 for the session-start notices lsp-ready and wsl-home, and 2.1.43 for refusal-watch, KWB-607: expected/settings.json is regenerated: one runner entry per event, the project's own hooks kept as they were; the other
// expected files are still the 0.9.15 kit's.) The kit's `update` of it must make the same settings, the same CLAUDE.md and layout.json ("configuration" its one new key), and
// the files and hashes of packs/manifest-<version>.json (scripts/counts.mts writes it). That file is the list of what changed on
// purpose: a change to an installed file shows in its diff, is read, and is kept; a change nobody listed is red here.
import { KIT, assert, join, readFileSync, test } from '../kit-cli.mts';
import { type Manifest, type ProjectInstall, type ProjectName, installOf, updatedProject } from '../../scripts/counts.mts';
import { readPack } from '../../lib/packs.mts';
import { drift, readPin } from '../../scripts/noop-pin.mts';
import { parseJson, toJson } from '../../packs/base/hooks/lib/json.mts';

const FX = join(KIT, 'test/fixtures/noop');
// The one change an update makes to every CLAUDE.md block since 0.9.15's recordings, listed here: the kit's command is named in the form
// that runs from a worktree too (KWB-359, d-13 of the kit-faults order). Any other change is still red.
const nowNamed = (file: string, text: string): string =>
  (['claude-md.txt', 'layout.json'].includes(file) ? text.replaceAll('npx --no-install @thedecipherist/claude-packs', 'node .claude/tools/kit.mjs') : text);
// And the "Right the first time" list (KWB-604).
const withoutList = (text: string): string => text.replace(/## Right the first time\n\n[^\n]*\n(?:- [^\n]*\n)+\n/, '');
// Also on purpose: a pack's `notes` lines in the block (KWB-602, audio-core: builds signed with a stable identity).
const withoutNotes = (text: string): string => (readPack('audio-core').notes ?? []).reduce((left, note) => left.replace(`- ${note}\n`, ''), text);
const expected = (project: string, file: string): string => nowNamed(file, readFileSync(join(FX, project, 'expected', file), 'utf8'));
const before = (project: string, file: string): string => nowNamed(file, readFileSync(join(FX, project, 'before', file), 'utf8'));
// The oracle is the pinned manifest (test/fixtures/noop/pinned-manifest.json), not packs/manifest-<version>.json: that one is written by
// the code under test. The pin changes only by `node scripts/noop-pin.mts`, which prints each file that differs; a red here lists them.
const manifest = (): Manifest => {
  const held = readPin(KIT);
  if (held === null) throw new Error('test/fixtures/noop/pinned-manifest.json is missing: run node scripts/noop-pin.mts');
  return held;
};
const AFTER_PIN = 'an installed file differs from the pinned manifest: read the list, then run node scripts/noop-pin.mts to pin it';

for (const project of ['stellix', 'sub37'] as const) {
  test(`${project}: update in synth-creator makes what 0.9.15 made, but for the configuration key`, () => {
    const { dir } = updatedProject(KIT, project);
    assert.equal(readFileSync(join(dir, '.claude/settings.json'), 'utf8'), expected(project, 'settings.json'), 'settings.json');
    assert.equal(withoutList(withoutNotes(readFileSync(join(dir, 'CLAUDE.md'), 'utf8'))), expected(project, 'claude-md.txt'), 'CLAUDE.md');
    const layout = parseJson<Record<string, unknown> & { concepts: Record<string, unknown> }>(readFileSync(join(dir, '.claude/layout.json'), 'utf8'));
    assert.ok(layout !== null);
    assert.equal(layout.configuration, 'synth-creator');
    delete layout.configuration;
    delete layout.concepts.js;   // 0.11.0: base's js concept (raw globs, so a complete layout gains it), for the dispatch laws
    delete layout.concepts['public-text'];   // 0.15.0: the writing pack's concept, raw globs too
    delete layout.concepts['hook-files']; delete layout.concepts['hook-config'];   // 0.18.0: the hook-proof pack's
    delete layout.concepts['drawn-ui']; delete layout.concepts['native-ui'];   // 2.0.0: where the page-drawing rules load
    delete layout.concepts['look-analysis'];   // 1.1.0: audio-core's, so straight-on-and-aligned loads where the analysis happens
    assert.equal(toJson(layout, { pretty: true }) + '\n', expected(project, 'layout.json'), 'layout.json, the key aside');
    const was = parseJson<ProjectInstall>(expected(project, 'lock.json'));
    const got = installOf(dir);
    assert.deepEqual(was?.packs, got.packs, 'the packs the lock names');
    assert.deepEqual(drift(manifest().projects[project], got), [], `the files and hashes the pin lists, no more, no fewer: ${AFTER_PIN}`);
    const moved = 'analyse-reference-look/SKILL.md';   // 1.4.0 (admiral-fleet W4): moved from audio-core to base, installed at the same place
    assert.equal(readFileSync(join(dir, '.claude/skills', moved), 'utf8'), readFileSync(join(KIT, 'packs/base/skills', moved), 'utf8'), `${moved}: moved, not lost`);
  });
}

test('an install that names no configuration gets synth-creator from its packs, and the same result', () => {
  const { dir, out } = updatedProject(KIT, 'sub37', null);
  assert.match(out, /configuration: synth-creator \(from its packs: base, audio-core\)/);
  assert.equal(readFileSync(join(dir, '.claude/settings.json'), 'utf8'), expected('sub37', 'settings.json'));
});

// admiral-fleet W3 (KWB-97): full-stack's template moved under packages/ and gained a web folder. A project installed with the
// template before it (test/fixtures/noop/full-stack/before/: the kit at f747567, the web app in channel/, the API in api/src) keeps
// its own layout on update: no template folder or concept added, the same CLAUDE.md, the manifest's files.
test('full-stack: an update keeps an existing project\'s own layout, and changes only the listed files', () => {
  const { dir } = updatedProject(KIT, 'full-stack');
  const was = parseJson<{ folders: unknown; concepts: unknown }>(before('full-stack', 'layout.json'));
  const layout = parseJson<{ folders: unknown; concepts: Record<string, unknown> }>(readFileSync(join(dir, '.claude/layout.json'), 'utf8'));
  assert.deepEqual(layout?.folders, was?.folders, 'its folders, no more, no fewer');
  delete layout?.concepts['drawn-ui'];   // 2.0.0: base's raw globs, where the page-drawing rules load
  assert.deepEqual(layout?.concepts, was?.concepts, 'its concepts');
  assert.equal(withoutList(readFileSync(join(dir, 'CLAUDE.md'), 'utf8')), before('full-stack', 'claude-md.txt'), 'CLAUDE.md');
  assert.deepEqual(drift(manifest().projects['full-stack'], installOf(dir)), [], `the files and hashes the pin lists: ${AFTER_PIN}`);
});

test('an installed file the manifest does not list, and one changed, are found (the plant)', () => {
  const held = manifest().projects.stellix;
  const [first = ''] = Object.keys(held.files);
  const planted: ProjectInstall = { packs: held.packs, files: { ...held.files, '.claude/hooks/unlisted.mjs': 'abc', [first]: 'changed' } };
  assert.deepEqual(drift(held, planted).sort(), [`${first}: changed`, '.claude/hooks/unlisted.mjs: not in the pin'].sort());
  assert.deepEqual(drift(held, held), []);
  const names: ProjectName[] = ['stellix', 'sub37', 'full-stack'];
  assert.deepEqual(Object.keys(manifest().projects), names);
});
