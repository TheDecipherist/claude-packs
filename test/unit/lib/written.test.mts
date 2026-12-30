// lib/written.mts: what a run wrote, as the command that commits it (KWB-587).
import assert from 'node:assert/strict';
import { unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { addCommand, writeState, writtenSince } from '../../../lib/written.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { git, projectWith } from '../../kit-cli.mts';

test('new, changed and removed files are listed; what was dirty before and not touched is not; a .pack-new is apart', () => {
  const dir = projectWith({ 'a.txt': 'a', 'gone.txt': 'g', 'mine.txt': 'm' }, 'written-');
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', 'a.txt', 'gone.txt', 'mine.txt');
  git(dir, 'commit', '-q', '-m', 'one');
  put(join(dir, 'mine.txt'), 'edited before the run');
  const before = writeState(dir);
  assert.ok(before);
  put(join(dir, 'a.txt'), 'changed');
  put(join(dir, 'new file.txt'), 'n');
  put(join(dir, 'b.txt.pack-new'), 'n');
  unlinkSync(join(dir, 'gone.txt'));
  assert.deepEqual(writtenSince(dir, before), { paths: ['a.txt', 'gone.txt', 'new file.txt'], beside: ['b.txt.pack-new'] });
  assert.equal(addCommand(['a.txt', "it's here"]), `git add -- a.txt 'it'\\''s here'`);
});

test('a folder that is in no repo has no list', () => {
  assert.equal(writeState(scratchDir('no-repo-')), null);
});
