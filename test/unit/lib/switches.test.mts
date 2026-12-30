// lib/switches.mts: what an install switches on. Every hook and check of a pack is on unless the pack holds it off with its reason, or the
// project declines it with its reason (KWB-626).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reportSwitches, switches } from '../../../lib/switches.mts';
import { availablePacks, packRoot, readPack } from '../../../lib/packs.mts';
import { proofsOffUnanswered } from '../../../lib/held.mts';
import { readJson } from '../../../packs/base/hooks/lib/json.mts';
import { join } from 'node:path';
import { scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import type { Layout, Lock } from '../../../packs/base/hooks/lib/types.d.mts';

const LAYOUT: Layout = { folders: {}, concepts: {} };
const lockOf = (packs: readonly string[], files: Record<string, string> = {}): Lock => ({ kit: '2.0.0', packs, files });

test('a pack the project is choosing now brings its hooks and checks, except those the pack holds off with a reason', () => {
  const { on, held } = switches(scratchDir('switch-'), ['base', 'postgres'], LAYOUT, lockOf([]));
  assert.ok(on.includes('hooks/git-guard.mjs'), 'a hook comes on');
  assert.ok(on.every((p) => /^(hooks|checks)\//.test(p)), 'only hooks and checks are switches');
  assert.ok(on.includes('checks/pg-timestamptz.json'), 'a check with no reason to be off is on (KWB-626)');
  assert.ok(!on.includes('checks/pg-index-concurrently.json') && held.includes('checks/pg-index-concurrently.json'), 'a check the pack holds off is held');
});

test('a hook a pack names onByDefault is on in a project that already had the pack, with no enable', () => {
  const { on } = switches(scratchDir('switch-law-'), ['base'], LAYOUT, lockOf(['base']));
  assert.ok(on.includes('hooks/shape-law.mjs'));
});

test('a pack the project already had switches on a hook it never had; a decline with its reason keeps it off (KWB-626)', () => {
  const dir = scratchDir('switch-had-');
  const had = switches(dir, ['base'], LAYOUT, lockOf(['base']));
  assert.ok(had.on.includes('hooks/git-guard.mjs') && !had.held.includes('hooks/git-guard.mjs'));
  const declined = { ...LAYOUT, declined: { 'hooks/git-guard.mjs': 'the project has no git' } } as Layout;
  const off = switches(dir, ['base'], declined, lockOf(['base']));
  assert.ok(off.held.includes('hooks/git-guard.mjs') && !off.on.includes('hooks/git-guard.mjs'));
  const bare = switches(dir, ['base'], { ...LAYOUT, declined: { 'hooks/git-guard.mjs': ' ' } } as Layout, lockOf(['base']));
  assert.ok(bare.on.includes('hooks/git-guard.mjs'), 'a decline with no reason is no decline');
});

test('a piece the pack holds off waits for enable, and every piece a kit pack holds off says why (KWB-626)', () => {
  const dir = scratchDir('switch-off-');
  const off = switches(dir, ['synth-creator'], LAYOUT, lockOf(['synth-creator']));
  assert.ok(off.held.includes('hooks/idle-wake.mjs') && !off.on.includes('hooks/idle-wake.mjs'));
  assert.ok(switches(dir, ['synth-creator'], { ...LAYOUT, enable: ['hooks/idle-wake.mjs'] }, lockOf(['synth-creator'])).on.includes('hooks/idle-wake.mjs'));
  for (const name of availablePacks()) {
    const pack = readPack(name) as unknown as { offByDefault?: Record<string, unknown>; ['optIn']?: unknown };
    for (const [piece, why] of Object.entries(pack.offByDefault ?? {})) assert.ok(String(why).trim().length > 20, `${name} ${piece} says why it is off`);
    assert.equal(readJson<{ optIn?: unknown }>(join(packRoot(name), 'pack.json'))?.optIn, undefined, `${name}: a piece is off only with its reason ("offByDefault"), never a bare "optIn"`);
  }
});

test('what the project already has stays on: a hook in the lock is in neither list (a planted wrong input: the lock names it)', () => {
  const { on, held } = switches(scratchDir('switch-lock-'), ['base'], LAYOUT, lockOf(['base'], { '.claude/hooks/git-guard.mjs': 'abc' }));
  assert.ok(![...on, ...held].includes('hooks/git-guard.mjs'));
});

test('reportSwitches says both lists, and nothing for an empty one', () => {
  const said: string[] = [];
  reportSwitches({ on: ['hooks/a.mjs'], held: ['checks/b.json'] }, (l) => said.push(l));
  assert.equal(said.length, 2);
  assert.match(said[0] ?? '', /switching on \(new to this project\): hooks\/a\.mjs/);
  assert.match(said[1] ?? '', /off, each by a decision with its reason .*: checks\/b\.json/);
  const none: string[] = [];
  reportSwitches({ on: [], held: [] }, (l) => none.push(l));
  assert.deepEqual(none, []);
});

test('an app proof or a part of one turned off with no reason is a problem; with its reason it is a decision (KWB-626)', () => {
  assert.deepEqual(proofsOffUnanswered({ appProof: { voices: false, follows: { pictures: false, entries: true } } }).map((l) => l.split(' ')[0]),
    ['appProof.voices', 'appProof.follows.pictures']);
  assert.deepEqual(proofsOffUnanswered({ appProof: { voices: false }, declined: { 'appProof.voices': 'an effect: it has no voices' } }), []);
  assert.deepEqual(proofsOffUnanswered({}), []);
});
