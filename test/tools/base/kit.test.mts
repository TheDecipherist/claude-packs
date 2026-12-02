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
