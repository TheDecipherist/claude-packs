// sync never registers a hook whose file it did not install (KWB-382, bandwarp WB-1094: app-proof was registered, app-proof.mjs was not
// there, and every tool call crashed with "Cannot find module").
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, readText, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { registerPack } from '../../../lib/packs.mts';
import { sync } from '../../../lib/sync.mts';

const ENABLED = { enable: ['hooks/ghost.mjs'] };
const hook = (file: string): string => `node "$CLAUDE_PROJECT_DIR/.claude/hooks/${file}"`;

/** A custom pack whose pack.json registers `ghost.mjs` and, when `shipped`, ships it. */
function ghostPack(shipped: boolean): string {
  const root = scratchDir('ghost-pack-');
  put(join(root, 'pack.json'), JSON.stringify({ name: 'ghost-pack', version: '1.0.0', type: 'custom', hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: hook('ghost.mjs'), timeout: 5, order: 5 }] }] }, optIn: [] }));
  if (shipped) put(join(root, 'hooks/ghost.mjs'), '// ghost\n');
  registerPack('ghost-pack', root);
  return root;
}

test('a registration whose hook file no pack ships is refused naming the file, and settings.json is not written', async () => {
  ghostPack(false);
  const dir = scratchDir('hooks-installed-');
  await assert.rejects(sync(dir, ['base', 'ghost-pack'], { log: () => {}, seedLayout: ENABLED }), /registers \.claude\/hooks\/ghost\.mjs, but no file of it was installed/);
  assert.equal(existsSync(join(dir, '.claude/settings.json')), false, 'nothing was registered');
});

test('the same pack with its hook file shipped installs, and registers the hook', async () => {
  ghostPack(true);
  const dir = scratchDir('hooks-installed-ok-');
  await sync(dir, ['base', 'ghost-pack'], { log: () => {}, seedLayout: ENABLED });
  assert.ok(existsSync(join(dir, '.claude/hooks/ghost.mjs')));
  assert.match(readText(join(dir, '.claude/settings.json')) ?? '', /ghost/);
});
