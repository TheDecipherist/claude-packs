// KWB-641: doctor is red for a record variable pointing into a worktree and for recordings inside the repo; the recordings folder
// outlives a clean-up.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { recordingsProblems } from '../../../lib/recordings-check.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { reaches } from '../../../packs/base/hooks/lib/recordings.mts';

// spelled in two parts, so doctor on the kit's own repo does not read these planted lines as a gate's variable
const TREES = ['.claude', 'worktrees'].join('/');

const repo = (files: Record<string, string>): string => {
  const dir = scratchDir('recordings-');
  for (const [path, text] of Object.entries(files)) put(join(dir, path), text);
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['add', '.'], { cwd: dir });
  return dir;
};

test('a gate variable that points into a worktree is red, and one at the recordings folder is not', () => {
  const bad = repo({ 'tests/Gates.cmake': `set(ENV{VSYNTHGT_CAPTURES} "/p/${TREES}/b/out/scratch")\n` });
  assert.match(recordingsProblems(bad, {}).join(), /Gates\.cmake:1: VSYNTHGT_CAPTURES points inside/);
  assert.deepEqual(recordingsProblems(repo({ 'tests/Gates.cmake': 'set(ENV{VSYNTHGT_CAPTURES} "/home/x-captures")\n' }), {}), []);
  assert.match(recordingsProblems(repo({ 'a': 'x' }), { VSYNTHGT_ORACLE: `/p/${TREES}/b/out` }).join(), /VSYNTHGT_ORACLE/);
  const inside = repo({ '.claude/layout.json': '{"recordings": "/nowhere"}' });
  put(join(inside, '.claude/layout.json'), JSON.stringify({ recordings: join(inside, 'out/captures') }));
  assert.match(recordingsProblems(inside, {}).join(), /is inside the repo/);
});

test('a path that holds the recordings, or lies in them, is reached', () => {
  assert.equal(reaches('/a/captures/run', '/a/captures'), true);
  assert.equal(reaches('/a', '/a/captures'), true);
  assert.equal(reaches('/a/other', '/a/captures'), false);
  assert.equal(reaches('/a', null), false);
});
