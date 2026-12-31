// lib/time-state.mts unsavedMin: a worktree's unsaved age counts the work a commit would take, never a tool's cache folder.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { git } from '../../../packs/base/hooks/lib/selftest.mts';
import { fixture } from '../../fixtures/installs.mts';

// the pack's lib imports base's, which sits beside it only in an install: the installed copy is the one judged
type UnsavedMin = (wt: string, now: number, env: NodeJS.ProcessEnv, untrackedSince?: number) => number | null;
const { unsavedMin } = await import(join(fixture('synth-creator'), '.claude/hooks/lib/time-state.mjs')) as { unsavedMin: UnsavedMin };

const repo = (): string => {
  const dir = scratchDir('time-state-');
  git(dir, 'init', '-q');
  put(join(dir, 'a.txt'), 'one\n');
  git(dir, 'add', 'a.txt');
  git(dir, 'commit', '-q', '-m', 'first');
  return dir;
};

test('a worktree holding only a tool\'s .cache folder is clean; an edited tracked file is unsaved', () => {
  const dir = repo();
  put(join(dir, '.cache/tool/state.bin'), 'x');
  put(join(dir, 'sub/.cache/more'), 'y');
  assert.equal(unsavedMin(dir, Date.now() / 1000, process.env), null);
  put(join(dir, 'a.txt'), 'two\n');
  const age = unsavedMin(dir, Date.now() / 1000 + 60, process.env);
  assert.ok(age !== null && age >= 0.9, `an edited file is unsaved: ${String(age)}`);
});

test('KWB-643: a worktree holding only generated caches is clean; an edited .py is unsaved', () => {
  const dir = repo();
  put(join(dir, 'tool.py'), 'x = 1\n');
  git(dir, 'add', 'tool.py');
  git(dir, 'commit', '-q', '-m', 'tool');
  for (const made of ['toolchain/emu/__pycache__/a.cpython-314.pyc', 'b.pyc', '.pytest_cache/v/x', 'node_modules/m/i.js']) put(join(dir, made), 'x');
  const later = Date.now() / 1000 + 60;
  assert.equal(unsavedMin(dir, later, process.env, 0), null);
  put(join(dir, 'tool.py'), 'x = 2\n');
  assert.ok((unsavedMin(dir, later, process.env, 0) ?? 0) >= 0.9);
});
