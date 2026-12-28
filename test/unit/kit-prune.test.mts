// KWB-551 (vsynthgt KF-1812): 26 worktrees whose branches had landed kept about 60 GB of CMake build trees. `worktree prune-builds`
// lists and clears those, and only those.
import assert from 'node:assert/strict';
import { existsSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { pruneBuilds } from '../../lib/kit-prune.mts';
import { worktreeCommand } from '../../lib/kit-worktree.mts';
import { git, projectWith } from '../kit-cli.mts';
import { put } from '../../packs/base/hooks/lib/files.mts';

/** A repo with an origin, a tracked proof under build/evidence and a tracked file under build/, and these worktrees: `landed` (one
 *  commit, on origin/main), `open` (one commit, not on it), `fresh` (made, not worked on), `dirty` (landed, a tracked change). */
function repo(): string {
  const dir = realpathSync(projectWith({ '.claude/layout.json': JSON.stringify({ folders: {} }), '.gitignore': 'out/\nbuild/\n', 'a.txt': 'one' }, 'prune-'));
  const hub = `${dir}.hub.git`;
  git(dir, 'init', '-q', '-b', 'main');
  put(join(dir, 'build/kept.txt'), 'tracked');
  git(dir, 'add', '.claude/layout.json', '.gitignore', 'a.txt');
  git(dir, 'add', '-f', 'build/kept.txt');
  git(dir, 'commit', '-q', '-m', 'one');
  git(dir, 'init', '-q', '--bare', '-b', 'main', hub);
  git(dir, 'remote', 'add', 'origin', hub);
  for (const name of ['landed', 'open', 'fresh', 'dirty']) {
    const tree = join(dir, '.claude/worktrees', name);
    git(dir, 'worktree', 'add', '-q', tree, '-b', `work/${name}`, 'main');
    if (name !== 'fresh') {
      put(join(tree, `${name}.txt`), name);
      git(tree, 'add', `${name}.txt`);
      git(tree, 'commit', '-q', '-m', name);
    }
    if (name === 'landed' || name === 'dirty') git(dir, 'merge', '-q', '--no-ff', '-m', `land ${name}`, `work/${name}`);
    for (const file of ['out/release/CMakeCache.txt', 'out/release/a.o', 'out/scratch/raw.bin', 'build/CMakeCache.txt', 'build/lib.a', 'build/evidence/W1/cpu.json', 'build/evidence/CMakeCache.txt']) put(join(tree, file), 'x');
  }
  put(join(dir, 'out/release/CMakeCache.txt'), 'the main checkout');
  put(join(dir, '.claude/worktrees/dirty/a.txt'), 'changed');
  git(dir, 'push', '-q', 'origin', 'main');
  return dir;
}

const run = (dir: string, dryRun: boolean): string => {
  const said: string[] = [];
  pruneBuilds(dir, {}, dryRun, (line) => said.push(String(line)));
  return said.join('\n');
};

const at = (dir: string, name: string, file: string): boolean => existsSync(join(dir, '.claude/worktrees', name, file));

test('--dry-run lists a landed worktree\'s build trees, keeps the others and removes nothing', () => {
  const dir = repo();
  const said = run(dir, true);
  assert.match(said, /would clear \.claude\/worktrees\/landed\/build \(/);
  assert.match(said, /would clear \.claude\/worktrees\/landed\/out\/release \(/);
  assert.doesNotMatch(said, /would clear \.claude\/worktrees\/(open|fresh|dirty)/);
  assert.doesNotMatch(said, /evidence/);
  assert.match(said, /kept open: its HEAD is not on origin\/main/);
  assert.match(said, /kept fresh: its branch work\/fresh has no commit of its own yet/);
  assert.match(said, /kept dirty: it holds a change to a tracked file/);
  assert.equal(at(dir, 'landed', 'out/release/a.o'), true);
});

test('without it the landed trees go; evidence, tracked files, scratch, open worktrees and the main checkout stay', () => {
  const dir = repo();
  run(dir, false);
  assert.equal(at(dir, 'landed', 'out/release'), false);
  assert.equal(at(dir, 'landed', 'build/lib.a'), false);
  assert.equal(at(dir, 'landed', 'build/CMakeCache.txt'), false);
  for (const file of ['build/evidence/W1/cpu.json', 'build/evidence/CMakeCache.txt', 'build/kept.txt', 'out/scratch/raw.bin']) assert.equal(at(dir, 'landed', file), true, file);
  for (const name of ['open', 'fresh', 'dirty']) assert.equal(at(dir, name, 'out/release/a.o'), true, name);
  assert.equal(existsSync(join(dir, 'out/release/CMakeCache.txt')), true);
});

test('the command runs it, from inside a worktree too', () => {
  const dir = repo();
  const said: string[] = [];
  assert.equal(worktreeCommand(join(dir, '.claude/worktrees/open'), ['prune-builds'], {}, (l) => said.push(String(l)), true), 0);
  assert.match(said.join('\n'), /2 build tree\(s\) of landed worktrees/);
});
