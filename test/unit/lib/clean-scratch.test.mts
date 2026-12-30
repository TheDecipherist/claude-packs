// lib/clean-scratch.mts: the scratch `clean` may take (KWB-590): old, untracked, unnamed and in no process's hands.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { oldScratch } from '../../../lib/clean-scratch.mts';
import { put } from '../../../packs/base/hooks/lib/files.mts';
import { git, projectWith } from '../../kit-cli.mts';

test('a tracked file, a whole name a tracked file says and a file a process names stay', () => {
  const dir = projectWith({ 'notes.md': 'the log data.bin\n', 'tmp/kept.txt': 'k', 'tmp/a.bin': 'x', 'tmp/data.bin': 'x', 'tmp/held.bin': 'x' }, 'scratch-');
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', 'notes.md', 'tmp/kept.txt');
  git(dir, 'commit', '-q', '-m', 'one');
  const processes = { rows: [{ pid: 9, ppid: 1, age: 0, cmd: `reader ${join(dir, 'tmp/held.bin')}` }], cwds: new Map<number, string>() };
  const gone = oldScratch(dir, 'tmp', { days: 7, now: Date.now() + 30 * 86_400_000, processes, checkouts: [dir] });
  assert.deepEqual(gone.map((u) => u.path), [join(dir, 'tmp/a.bin')], '`a.bin` is not named by `data.bin`');
});
