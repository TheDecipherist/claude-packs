// lib/install-files.mts: the imports of the installed hooks and tools, on disk and in git (KWB-385, KWB-587).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { importProblems, untrackedImportProblems } from '../../../lib/install-files.mts';
import { git, projectWith } from '../../kit-cli.mts';

test('a committed hook importing a file git does not track is a problem; an uncommitted hook and a missing file are not that one', () => {
  const dir = projectWith({ '.claude/hooks/h.mjs': "import './lib/x.mjs';\n", '.claude/hooks/lib/x.mjs': '' }, 'imports-');
  git(dir, 'init', '-q', '-b', 'main');
  assert.deepEqual(untrackedImportProblems(dir), [], 'nothing is committed yet: a first install');
  git(dir, 'add', '.claude/hooks/h.mjs');
  git(dir, 'commit', '-q', '-m', 'the hook, its lib left out');
  assert.deepEqual(importProblems(dir), [], 'the file is on this disk');
  assert.match(untrackedImportProblems(dir).join(), /\.claude\/hooks\/h\.mjs is in git and imports \.claude\/hooks\/lib\/x\.mjs, which git does not track/);
  git(dir, 'add', '.claude/hooks/lib/x.mjs');
  assert.deepEqual(untrackedImportProblems(dir), []);
});
