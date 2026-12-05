// KWB-412: a worktree made by the kit has each look's git-ignored reference picture, linked to the main checkout's copy. bandwarp's W13
// worktree had none (design/reference/*/*.png is ignored), so 24 look gates failed until an agent copied them from another worktree.
import assert from 'node:assert/strict';
import { existsSync, lstatSync, readlinkSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { addWorktree, ignoredReferences, linkReferences, mainCheckout } from '../../lib/kit-worktree.mts';
import { git, projectWith } from '../kit-cli.mts';
import { put } from '../../packs/base/hooks/lib/files.mts';

const LAYOUT = JSON.stringify({ folders: {}, looks: [
  { name: 'page', reference: 'design/ref/a.png', references: ['design/ref/a.png', 'design/ref/b.png'], code: ['src/**'] },
  { name: 'gone', reference: 'design/ref/missing.png', code: ['src/**'] },
] });

/** A repo whose look draws from an ignored picture (a.png, present only in the main checkout) and a tracked one (b.png). */
function repo(): string {
  const dir = realpathSync(projectWith({ '.claude/layout.json': LAYOUT, '.gitignore': 'design/ref/a.png\ndesign/ref/beside.png\nother/\n', 'design/ref/b.png': 'tracked' }, 'worktree-'));
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '.claude/layout.json', '.gitignore', 'design/ref/b.png');
  git(dir, 'commit', '-q', '-m', 'one');
  put(join(dir, 'design/ref/a.png'), 'the user picture');
  put(join(dir, 'design/ref/beside.png'), 'read by a gate, named by no look');   // KWB-413: in a reference's folder, ignored
  put(join(dir, 'other/elsewhere.png'), 'ignored, in no reference folder');
  return dir;
}

test('the control: a plain git worktree add leaves the ignored picture behind', () => {
  const dir = repo();
  git(dir, 'worktree', 'add', '-q', join(dir, '.claude/worktrees/plain'), '-b', 'work/plain', 'HEAD');
  assert.equal(existsSync(join(dir, '.claude/worktrees/plain/design/ref/a.png')), false);
});

test('worktree add links each ignored reference to the main checkout, leaves tracked ones, skips absent ones', () => {
  const dir = repo();
  assert.deepEqual(ignoredReferences(dir), ['design/ref/a.png', 'design/ref/beside.png']);   // not other/elsewhere.png
  const { tree, linked } = addWorktree(dir, 'w1', 'work/w1', 'HEAD');
  assert.equal(tree, join(dir, '.claude/worktrees/w1'));
  assert.deepEqual(linked, ['design/ref/a.png', 'design/ref/beside.png']);
  const at = join(tree, 'design/ref/a.png');
  assert.equal(lstatSync(at).isSymbolicLink(), true);
  assert.equal(readlinkSync(at), join(dir, 'design/ref/a.png'));
  assert.equal(lstatSync(join(tree, 'design/ref/b.png')).isSymbolicLink(), false);   // tracked: the checkout's own
  assert.equal(git(tree, 'status', '--porcelain'), '');                                // the link is ignored, the tree clean
  assert.equal(mainCheckout(tree), dir);                                               // from inside the worktree: the same main
  assert.deepEqual(linkReferences(dir, tree), []);                                     // a second link changes nothing
});

test('worktree link fills a worktree made by hand, and a name outside the rule is refused', () => {
  const dir = repo();
  git(dir, 'worktree', 'add', '-q', join(dir, '.claude/worktrees/hand'), '-b', 'work/hand', 'HEAD');
  assert.deepEqual(linkReferences(dir, join(dir, '.claude/worktrees/hand')), ['design/ref/a.png', 'design/ref/beside.png']);
  assert.throws(() => addWorktree(dir, '../out', 'work/out', 'HEAD'), /letters, digits, dots and dashes/);
});
