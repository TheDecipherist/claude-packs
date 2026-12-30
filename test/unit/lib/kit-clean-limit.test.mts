// KWB-617 (vsynthgt KF-1870): `clean` ran 11 hours on about 40 worktrees, a `git grep` of every scratch name in every checkout, once
// for every checkout. Planted: 30 worktrees with 40 old scratch files each, a second clean beside a running one, a spent time limit.
import assert from 'node:assert/strict';
import { existsSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { cleanCommand } from '../../../lib/kit-clean.mts';
import { put } from '../../../packs/base/hooks/lib/files.mts';
import { git, projectWith } from '../../kit-cli.mts';

const NOBODY = { rows: [], cwds: new Map<number, string>() };
const LATER = Date.now() + 30 * 86_400_000;

function rig(trees: number, files: number): string {
  const dir = realpathSync(projectWith({ '.gitignore': 'out/\n.claude/worktrees/\n', 'notes.md': 'out/scratch/named.bin and kept-0-1.log\n' }, 'clean-many-'));
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '.gitignore', 'notes.md');
  git(dir, 'commit', '-q', '-m', 'one');
  for (let t = 0; t < trees; t += 1) {
    const at = join(dir, '.claude/worktrees', `w${t}`);
    git(dir, 'worktree', 'add', '-q', at, '-b', `work/w${t}`, 'main');
    put(join(at, `w${t}.txt`), 'w');
    git(at, 'add', `w${t}.txt`);
    git(at, 'commit', '-q', '-m', 'work');
    for (let f = 0; f < files; f += 1) put(join(at, `out/scratch/kept-${t}-${f}.log`), 'x');
  }
  git(dir, 'init', '-q', '--bare', '-b', 'main', `${dir}.hub.git`);
  git(dir, 'remote', 'add', 'origin', `${dir}.hub.git`);
  git(dir, 'push', '-q', 'origin', '--all');
  git(dir, 'fetch', '-q', 'origin');
  return dir;
}

const run = (dir: string, more: { apply?: boolean; limitMs?: number } = {}): { code: number; said: string } => {
  const said: string[] = [];
  const code = cleanCommand(dir, (line) => said.push(String(line)), { now: LATER, processes: () => NOBODY, cache: () => null, ...more });
  return { code, said: said.join('\n') };
};

test('a project of many worktrees is reported inside the limit, each worktree and checkout said once', () => {
  const dir = rig(30, 40);
  const started = Date.now();
  const { code, said } = run(dir);
  assert.equal(code, 0, said);
  assert.ok(Date.now() - started < 60_000, said);
  assert.equal(said.match(/^reading worktree \d+ of 30: /gm)?.length, 30);
  assert.equal(said.match(/^reading what tracked files name: 31 checkout\(s\)$/gm)?.length, 1);
});

test('a spent time limit stops with a message and deletes nothing', () => {
  const dir = rig(2, 2);
  const { code, said } = run(dir, { apply: true, limitMs: 1 });
  assert.equal(code, 1);
  assert.match(said, /clean: stopped after [\d.]+ s, before it had read everything; nothing was deleted/);
  assert.equal(existsSync(join(dir, '.claude/worktrees/w0/out/scratch/kept-0-0.log')), true);
  assert.equal(existsSync(join(dir, '.git/claude-packs-clean.lock')), false, 'the lock is given back');
});

test('a second clean is refused while the first runs; a dead one\'s lock is taken over', () => {
  const dir = rig(1, 1);
  const lock = join(dir, '.git/claude-packs-clean.lock');
  put(lock, String(process.ppid));
  const beside = run(dir);
  assert.equal(beside.code, 1);
  assert.match(beside.said, new RegExp(`another clean of this project is running \\(pid ${process.ppid}\\)`));
  put(lock, '999999999');
  assert.equal(run(dir).code, 0);
  assert.equal(existsSync(lock), false);
});
