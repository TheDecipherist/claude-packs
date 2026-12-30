// KWB-625 (vsynthgt B-3054): the sync rules were text, and a synth was built whole where synced delays never followed the DAW.
// Installed: the two hooks' selftests; init writes the manifest and the first probe and doctor fails without them; sync-probe passes
// a renderer that follows the clock at its absolute beats and fails one that is deaf, or right in spacing only.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { seedTimeManifest, timeProblems } from '../../../lib/time-seed.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { fixture } from '../../fixtures/installs.mts';
import { git } from '../../kit-cli.mts';

const installed = (rel: string): string => join(fixture('synth-creator'), '.claude', rel);

test('time-law and time-gate refuse what they plant, and allow the right form', () => {
  for (const hook of ['time-law', 'time-gate']) {
    const r = spawnSync('node', [installed(`hooks/${hook}.mjs`), '--selftest'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  }
});

test('a new audio project is written its manifest and first probe, and doctor fails one without them', () => {
  const dir = scratchDir('time-seed-');
  assert.match(timeProblems(dir, ['audio-core']).join(), /design\/time\.json is missing/);
  assert.deepEqual(timeProblems(dir, ['base']), []);
  seedTimeManifest(dir, () => {});
  assert.deepEqual(timeProblems(dir, ['audio-core']), []);
  assert.ok(existsSync(join(dir, 'tests/sync/render_case.py')));
  rmSync(join(dir, 'tests/sync/render_case.py'));
  assert.match(timeProblems(dir, ['audio-core']).join(), /no sync probe/);
  assert.ok(existsSync(join(fixture('synth-creator'), 'design/time.json')), 'init wrote it');
});

// a renderer of a delay's echoes: `follows` is the clock it takes; "spacing" is right apart and a quarter beat late
const RENDER = `
import { beatAt } from BEATS;
const follows = process.argv[2], c = JSON.parse(process.argv[3]);
const division = c.division === '1/8' ? 0.5 : 1;
const clock = follows === 'deaf' || c.plant ? { source: 'internal', internalBpm: 120, tempo: [[0, 120]] } : c;
const late = follows === 'spacing' ? division / 2 : 0;
const onsets = [];
let last = 0;
for (let t = 0; t < c.seconds; t += 0.0005) {
  const n = Math.floor((beatAt(clock, t) - late) / division + 1e-9);
  if (n !== last && t > 0) onsets.push(t);
  last = n;
}
console.log(JSON.stringify({ onsets, maxStep: 0.1 }));
`;

test('sync-probe passes a renderer on the DAW\'s beat and fails a deaf one and a phase error', () => {
  const dir = scratchDir('sync-probe-');
  put(join(dir, 'render.mjs'), RENDER.replace('BEATS', JSON.stringify(installed('hooks/lib/sync-report.mjs'))));
  put(join(dir, 'src/delay.cpp'), 'x\n');
  git(dir, 'init', '-q');
  const probe = (follows: string): { status: number | null; said: string } => {
    put(join(dir, 'design/time.json'), JSON.stringify({ render: ['node', 'render.mjs', follows], destinations: [
      { id: 'delay.time', kind: 'rhythm', sync: ['host', 'internal', 'midi'], divisions: ['1/8'], default: 'synced', probe: 'delay', files: ['src/delay.cpp'] }] }));
    const r = spawnSync('node', [installed('tools/sync-probe.mjs'), '--all'], { cwd: dir, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
    return { status: r.status, said: r.stdout + r.stderr };
  };
  const good = probe('host');
  assert.equal(good.status, 0, good.said);
  assert.equal(readdirSync(join(dir, 'build/evidence/sync')).length, 1);
  const deaf = probe('deaf');
  assert.equal(deaf.status, 1, deaf.said);
  assert.match(deaf.said, /RED delay\.time host90/);
  const spaced = probe('spacing');
  assert.equal(spaced.status, 1, spaced.said);
  assert.match(spaced.said, /off the 0\.5-beat grid/);
});
