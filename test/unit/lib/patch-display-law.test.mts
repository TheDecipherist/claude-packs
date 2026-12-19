// KWB-453: an edit layer's main patch display carries previous and next arrows and opens the presets page on a click.
// The law is a rule plus two skill steps; this holds that each exists and names the parts a gate must prove.
import { existsSync, readFileSync } from 'node:fs';
import { join as path } from 'node:path';
import { KIT, assert, test } from '../../kit-cli.mts';

const read = (rel: string): string => (existsSync(path(KIT, rel)) ? readFileSync(path(KIT, rel), 'utf8') : '');
const RULE = 'packs/audio-core/rules/patch-display-steps-and-opens.md';

test('the rule names the arrows, the shared load, the click, the proof and the two plants (KWB-453)', () => {
  const rule = read(RULE);
  for (const word of ['previous', 'next', 'same load', 'presets page', 'real editor', 'arrow does nothing', 'display click opens nothing', '## Check', 'Always do:', 'Never do:'])
    assert.ok(rule.includes(word), `${RULE} must say "${word}"`);
});

test('design-the-edit-layer asks the prompt for the arrows and corrects a mock-up without them (KWB-453)', () => {
  const skill = read('packs/audio-core/skills/design-the-edit-layer/SKILL.md');
  assert.ok(skill.includes('patch-display-steps-and-opens'), 'the skill must cite the rule');
  assert.match(skill, /previous and next arrows/);
  assert.match(skill, /corrected before (it is )?approv/);
});

test('analyse-reference-look lists the arrows as a house-law census row the picture may omit (KWB-453)', () => {
  const skill = read('packs/base/skills/analyse-reference-look/SKILL.md');
  assert.ok(skill.includes('patch-display-steps-and-opens'), 'the skill must cite the rule');
  assert.match(skill, /house law/);
  assert.match(skill, /waivers/);
});
