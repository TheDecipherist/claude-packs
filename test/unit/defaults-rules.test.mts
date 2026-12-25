// KWB-497, KWB-488, KWB-489, KWB-491: the defaults every synth's edit layer needs, the idle lead, the reach of an unattended run and a
// gate case set aside for another bug. Each law is rule or skill text, so this holds that the text names the parts a reader must act on.
import { existsSync, readFileSync } from 'node:fs';
import { join as path } from 'node:path';
import { KIT, assert, test } from '../kit-cli.mts';

const read = (rel: string): string => (existsSync(path(KIT, rel)) ? readFileSync(path(KIT, rel), 'utf8') : '');
const has = (rel: string, words: readonly (string | RegExp)[]): void => {
  const text = read(rel);
  assert.ok(text.length > 0, `${rel} is missing`);
  for (const w of words) assert.ok(typeof w === 'string' ? text.includes(w) : w.test(text), `${rel} must say ${String(w)}`);
};

test('KWB-497: the header rule names every default control and the maker from the environment', () => {
  has('packs/audio-core/rules/the-header-is-the-same-on-every-page.md',
    ['SYNTH_MAKER', 'OCTAVE', 'FAV', 'SAVE', 'PANEL', 'EDIT', 'SETTINGS', 'main-volume-knob', 'patch-display-steps-and-opens', '## Check', 'Always do:', 'Never do:']);
});

test('KWB-497: a control that does nothing in the patch is dimmed, from a sourced reason, and the acts gate presses it', () => {
  has('packs/audio-core/rules/a-control-that-does-nothing-is-dimmed.md',
    ['dimmed', 'source tag', 'acts', 'a dimmed control that still acts', '## Check', 'Always do:', 'Never do:']);
});

test('KWB-497: design-the-edit-layer carries the defaults as steps and stays under the skill limit', () => {
  const rel = 'packs/audio-core/skills/design-the-edit-layer/SKILL.md';
  has(rel, ['the-header-is-the-same-on-every-page', 'a-control-that-does-nothing-is-dimmed', /manual decides the tabs/, /photo/, /hex/]);
  assert.ok(read(rel).length < 8000, 'a skill stays under 8,000 characters');
});

test('KWB-497: write-an-image-prompt forbids chaining a generated picture and pins what does not change', () => {
  const rel = 'packs/base/skills/write-an-image-prompt/SKILL.md';
  has(rel, [/never a generated picture/i, /hex/, /what is not changing/, /drift/]);
  assert.ok(read(rel).length < 8000);
});

test('KWB-488: an unattended run never waits on its own run in one worktree, and free slots with ready work are used', () => {
  has('packs/base/rules/unattended-runs.md', [/second worktree/, /agents: N more/, /free slot/]);
  has('packs/synth-creator/rules/long-work-in-the-background.md', [/second worktree/]);
});

test('KWB-489: unattended-runs says what is the owner\'s and what is the house\'s own reach', () => {
  has('packs/base/rules/unattended-runs.md', [/reference library/, /guards\.git\.linked/, /third party|published/, /standing word/, /publishing/]);
});

test('KWB-491: bug-fix-starts-red tells a worker what to do with a case red for another bug', () => {
  has('packs/base/rules/bug-fix-starts-red.md', [/another open bug/, /by name/, /its reason/, /its end/, /standing word/]);
});
