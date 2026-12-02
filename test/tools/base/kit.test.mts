// kit.mts: the project's own claude-packs, found from any folder of the project, a worktree under .claude/worktrees included (KWB-359).
import assert from 'node:assert/strict';
import { chmodSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { kitBin } from '../../../packs/base/tools/kit.mts';

test('a worktree under .claude/worktrees finds the main checkout\'s claude-packs, and a folder with none above it finds nothing', () => {
  const dir = scratchDir('kit-');
  const bin = join(dir, 'node_modules/.bin/claude-packs');
  put(bin, '#!/bin/sh\necho kit ran\n');
  chmodSync(bin, 0o755);
  put(join(dir, '.claude/worktrees/w1/package.json'), '{ "name": "project" }\n');
  assert.equal(kitBin(join(dir, '.claude/worktrees/w1')), bin);
  assert.equal(kitBin(dir), bin);
  assert.equal(kitBin(scratchDir('kit-none-')), null);
});

// KWB-367: in the kit's own checkout (its package.json names the kit) there is no node_modules/.bin/claude-packs: the kit is the
// checkout itself, so kit.mjs runs its bin/claude-packs.mjs, from the checkout and from a worktree under it
test('the kit\'s own checkout finds its own bin/claude-packs.mjs, from the checkout and from a worktree', () => {
  const dir = scratchDir('kit-self-');
  put(join(dir, 'package.json'), '{ "name": "@thedecipherist/claude-packs" }\n');
  put(join(dir, 'bin/claude-packs.mjs'), '// the kit\n');
  put(join(dir, '.claude/worktrees/w1/package.json'), '{ "name": "@thedecipherist/claude-packs" }\n');
  put(join(dir, '.claude/worktrees/w1/bin/claude-packs.mjs'), '// the kit\n');
  assert.equal(kitBin(dir), join(dir, 'bin/claude-packs.mjs'));
  assert.equal(kitBin(join(dir, '.claude/worktrees/w1')), join(dir, '.claude/worktrees/w1/bin/claude-packs.mjs'));
  put(join(dir, 'other/package.json'), '{ "name": "a-project" }\n');
  put(join(dir, 'other/bin/claude-packs.mjs'), '// not the kit\n');
  assert.equal(kitBin(join(dir, 'other')), join(dir, 'bin/claude-packs.mjs'), 'a bin of that name in a project that is not the kit is no kit');
});
