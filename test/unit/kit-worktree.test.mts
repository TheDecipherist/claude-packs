// KWB-412: a worktree made by the kit has each look's git-ignored reference picture, linked to the main checkout's copy. bandwarp's W13
// worktree had none (design/reference/*/*.png is ignored), so 24 look gates failed until an agent copied them from another worktree.
import assert from 'node:assert/strict';
import { existsSync, lstatSync, readlinkSync, realpathSync, renameSync } from 'node:fs';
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

// KWB-514 (KF-53): every push goes by URL and moves no local origin/<branch>, so `--from origin/<branch>` was the last fetch's head
/** A repo whose origin is a bare repo beside it, pushed to by URL after the one fetch: origin/main is one commit behind the remote. */
function staleOrigin(): { dir: string; hub: string; head: string } {
  const dir = repo();
  const hub = `${dir}.hub.git`;
  git(dir, 'init', '-q', '--bare', '-b', 'main', hub);
  git(dir, 'remote', 'add', 'origin', hub);
  git(dir, 'push', '-q', 'origin', 'main');                          // origin/main = one
  put(join(dir, 'two.txt'), 'two');
  git(dir, 'add', 'two.txt');
  git(dir, 'commit', '-q', '-m', 'two');
  git(dir, 'push', '-q', hub, 'main');                               // by URL: origin/main stays at one
  return { dir, hub, head: git(dir, 'rev-parse', 'HEAD').trim() };
}

test('the control: a plain worktree from a stale origin/<branch> starts on the old head', () => {
  const { dir, head } = staleOrigin();
  git(dir, 'worktree', 'add', '-q', join(dir, '.claude/worktrees/plain'), '-b', 'work/plain', 'origin/main');
  assert.notEqual(git(join(dir, '.claude/worktrees/plain'), 'rev-parse', 'HEAD').trim(), head);
});

test('worktree add --from origin/<branch> starts on the remote\'s own head, and says the ref was behind', () => {
  const { dir, head } = staleOrigin();
  const { tree, fresh } = addWorktree(dir, 'fresh', 'work/fresh', 'origin/main');
  assert.equal(git(tree, 'rev-parse', 'HEAD').trim(), head);
  assert.equal(git(dir, 'rev-parse', 'origin/main').trim(), head);   // the ref is level now
  assert.deepEqual(fresh && 'moved' in fresh ? [fresh.moved, fresh.sha] : null, [true, head]);
  const level = addWorktree(dir, 'again', 'work/again', 'origin/main').fresh;
  assert.deepEqual(level && 'moved' in level ? level.moved : null, false);   // level now: nothing fetched
});

test('worktree add --from a remote that does not answer starts from the local ref and says it could not check', () => {
  const { dir, hub } = staleOrigin();
  renameSync(hub, `${hub}.away`);
  const { fresh } = addWorktree(dir, 'blind', 'work/blind', 'origin/main');
  assert.equal(fresh !== null && 'error' in fresh, true);
});

test('a --from that is not a remote branch is not judged', () => {
  const { dir } = staleOrigin();
  assert.equal(addWorktree(dir, 'local', 'work/local', 'HEAD').fresh, null);
});
