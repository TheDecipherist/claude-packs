// trunk.mts: the one reader of the project's trunk (KWB-389): layout.json "trunk", else the branch the main checkout is on, else main.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { commitFiles, git, scratchProject } from '../../../packs/base/hooks/lib/selftest.mts';
import { isTrunkBranch, refIsTrunk, trunkOf, trunkRef } from '../../../packs/base/hooks/lib/trunk.mts';

const repo = (layout: object | null, branch: string): string => {
  const dir = scratchProject({ 'a.txt': 'a\n' }, layout);
  git(dir, 'init', '-q', '-b', 'main');
  commitFiles(dir, 'base', {});
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'main');
  if (branch !== 'main') git(dir, 'switch', '-q', '-c', branch);
  return dir;
};
const env = process.env;

test('the fallback order: the layout key, then the branch the main checkout is on, then main', () => {
  const keyed = repo({ trunk: 'work/bandwarp' }, 'work/other');
  assert.deepEqual(trunkOf(keyed, env), { name: 'work/bandwarp', source: 'layout' });
  const held = repo(null, 'work/held');
  assert.deepEqual(trunkOf(held, env), { name: 'main', source: 'default' }, 'read in the main checkout itself, its branch is the work, not the trunk');
  const wt = join(held, '.claude/worktrees/w');
  git(held, 'worktree', 'add', '-q', '--detach', wt);
  assert.deepEqual(trunkOf(wt, env), { name: 'work/held', source: 'main-checkout' }, 'read from a worktree, the main checkout\'s branch');
  const detached = repo(null, 'main');
  git(detached, 'checkout', '-q', '--detach');
  assert.deepEqual(trunkOf(detached, env), { name: 'main', source: 'default' });
});

test('the ref to diff against is origin/<trunk> when it exists, else the local branch, else the old origin/main', () => {
  const dir = repo({ trunk: 'work/t' }, 'work/t');
  assert.equal(trunkRef(dir, env), 'work/t', 'the local branch, with no origin copy');
  git(dir, 'update-ref', 'refs/remotes/origin/work/t', 'HEAD');
  assert.equal(trunkRef(dir, env), 'origin/work/t');
  const missing = repo({ trunk: 'work/gone' }, 'main');
  assert.equal(trunkRef(missing, env), 'origin/main', 'a named trunk that is no ref here reads as before');
});

test('a landing is on the trunk, main or master; merging the trunk itself is none', () => {
  const dir = repo({ trunk: 'work/t' }, 'main');
  assert.ok(isTrunkBranch(dir, env, 'work/t') && isTrunkBranch(dir, env, 'main') && isTrunkBranch(dir, env, 'master'));
  assert.ok(!isTrunkBranch(dir, env, 'work/x') && !isTrunkBranch(dir, env, ''));
  assert.ok(refIsTrunk(dir, env, 'origin/work/t') && refIsTrunk(dir, env, 'work/t') && refIsTrunk(dir, env, 'origin/main'));
  assert.ok(!refIsTrunk(dir, env, 'work/t2') && !refIsTrunk(dir, env, 'work/x'));
});
