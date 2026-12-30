// lib/sync.mts and lib/switches.mts: an install, the never-overwrite contract, and what switches on.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, readText, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { isModified, readLock } from '../../../lib/manifest.mts';
import { createFolders, sync } from '../../../lib/sync.mts';
import { reportSwitches, switches } from '../../../lib/switches.mts';
import { readPack } from '../../../lib/packs.mts';

const quiet = (): { said: string[]; log: (l: string) => void } => { const said: string[] = []; return { said, log: (l) => said.push(l) }; };

test('a first install writes the lock, the layout and the CLAUDE.md block', async () => {
  const dir = scratchDir('sync-first-');
  const { said, log } = quiet();
  const out = await sync(dir, ['base'], { log });
  assert.ok(out.packNames.includes('base'));
  assert.ok(existsSync(join(dir, '.claude/layout.json')));
  assert.match(readText(join(dir, 'CLAUDE.md')) ?? '', /claude-packs:start/);
  const lock = readLock(join(dir, '.claude'));
  assert.deepEqual(lock.packs.includes('base'), true);
  assert.ok(Object.keys(lock.files).length > 10);
  assert.match(said.join('\n'), /files managed/);
});

test('a file the user edited is kept, and the pack\'s version goes beside it as .pack-new', async () => {
  const dir = scratchDir('sync-keep-');
  await sync(dir, ['base'], { log: () => {} });
  const rule = Object.keys(readLock(join(dir, '.claude')).files).find((f) => f.includes('/rules/'));
  assert.ok(rule);
  put(join(dir, rule), 'my own text\n');
  const { said, log } = quiet();
  await sync(dir, null, { log });
  assert.equal(readText(join(dir, rule)), 'my own text\n');
  assert.ok(existsSync(`${join(dir, rule)}.pack-new`));
  assert.match(said.join('\n'), /you edited/);
});

test('a same-named file the packs never made is kept, never overwritten', async () => {
  const dir = scratchDir('sync-theirs-');
  put(join(dir, '.claude/rules/test-only-what-changed.md'), 'theirs\n');
  await sync(dir, ['base'], { log: () => {} });
  assert.equal(readText(join(dir, '.claude/rules/test-only-what-changed.md')), 'theirs\n');
});

test('a layout.json that is not JSON stops the install before anything is written', async () => {
  const dir = scratchDir('sync-bad-');
  put(join(dir, '.claude/layout.json'), '{ nope');
  await assert.rejects(sync(dir, ['base'], { log: () => {} }), /not valid JSON/);
  assert.ok(!existsSync(join(dir, '.claude/claude-packs.lock.json')));
});

test('createFolders makes the layout\'s folders and not a planned one', () => {
  const dir = scratchDir('sync-folders-');
  createFolders(dir, { folders: { a: { path: 'src/a' }, b: { path: 'later', planned: true } } });
  assert.ok(existsSync(join(dir, 'src/a')));
  assert.ok(!existsSync(join(dir, 'later')));
});

test('a pack switches its hooks on, whether the project chooses it now or had it; only what the pack holds off with a reason waits (KWB-626)', async () => {
  const dir = scratchDir('sync-switch-');
  const first = await sync(dir, ['base'], { log: () => {} });
  const lock = readLock(join(dir, '.claude'));
  // base holds nothing off since KWB-626 (agent-model, refusals-judged and run-keeps-going are on everywhere)
  const optIn = readPack('base').optIn ?? [];
  assert.deepEqual(switches(dir, first.packNames, first.layout, lock), { on: [], held: optIn, asks: [] });
  const fresh = switches(dir, ['base'], first.layout, { kit: '', packs: [], files: {} });
  assert.deepEqual(fresh.held, optIn);
  const { said, log } = quiet();
  reportSwitches({ on: ['hooks/a.mjs'], held: ['hooks/b.mjs'] }, log);
  assert.match(said.join('\n'), /switching on.*hooks\/a\.mjs/);
  assert.match(said.join('\n'), /off, each by a decision with its reason.*hooks\/b\.mjs/);
});

// KWB-545 (vsynthgt KF-1808): a rule's `paths:` list is generated, so a rule that differs only there was not edited by anyone: a
// merge or a new folder leaves a list that matches neither the lock's hash nor the template
const stale = (text: string): string => text.replace(/^paths:\n(?: {2}- .*\n)+/m, 'paths:\n  - "an-older-list/**"\n');
const pathedRule = (dir: string): string => {
  const rule = Object.keys(readLock(join(dir, '.claude')).files).find((f) => f.includes('/rules/') && /^paths:/m.test(readText(join(dir, f)) ?? ''));
  assert.ok(rule);
  return rule;
};

test('a rule whose paths list alone differs from the install is no edit: no copy, and the list is written again', async () => {
  const dir = scratchDir('sync-paths-');
  await sync(dir, ['base'], { log: () => {} });
  const rule = pathedRule(dir);
  const installed = readText(join(dir, rule)) ?? '';
  put(join(dir, rule), stale(installed));
  const { said, log } = quiet();
  await sync(dir, null, { log });
  assert.doesNotMatch(said.join('\n'), /you edited/);
  assert.ok(!existsSync(`${join(dir, rule)}.pack-new`));
  assert.equal(readText(join(dir, rule)), installed);
});

test('a rule whose body was edited is kept, whatever its paths list says', async () => {
  const dir = scratchDir('sync-body-');
  await sync(dir, ['base'], { log: () => {} });
  const rule = pathedRule(dir);
  const mine = `${stale(readText(join(dir, rule)) ?? '')}\nMy own line.\n`;
  put(join(dir, rule), mine);
  const { said, log } = quiet();
  await sync(dir, null, { log });
  assert.match(said.join('\n'), /you edited/);
  assert.equal(readText(join(dir, rule)), mine);
  assert.ok(existsSync(`${join(dir, rule)}.pack-new`));
});

test('the lock keeps each rule\'s body hash: an untouched body under another paths list is not modified, even when the kit\'s rule has since changed', async () => {
  const dir = scratchDir('sync-lockbody-');
  await sync(dir, ['base'], { log: () => {} });
  const rule = pathedRule(dir);
  put(join(dir, rule), stale(readText(join(dir, rule)) ?? ''));
  assert.equal(isModified(dir, rule, readLock(join(dir, '.claude'))), false);
  put(join(dir, rule), `${readText(join(dir, rule)) ?? ''}mine\n`);
  assert.equal(isModified(dir, rule, readLock(join(dir, '.claude'))), true);
});
