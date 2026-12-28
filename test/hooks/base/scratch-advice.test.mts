// KWB-381: the scratch folder stay-inside advises is one git ignores in that repository, with no hand step.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { advisedScratch, gitIgnores } from '../../../packs/base/hooks/lib/scratch-advice.mts';
import { sync } from '../../../lib/sync.mts';

const repo = (gitignore: string): string => {
  const d = mkdtempSync(join(tmpdir(), 'scratch-advice-'));
  execFileSync('git', ['init', '-q'], { cwd: d });
  writeFileSync(join(d, '.gitignore'), gitignore);
  return d;
};

test('a repo that ignores out/ is advised out/scratch', () => {
  const d = repo('out/\n');
  assert.equal(advisedScratch(d, { folders: {}, concepts: {} }, process.env), 'out/scratch');
  assert.ok(gitIgnores(d, 'out/scratch', process.env));
});

test('a repo that ignores only build/ is advised a folder it ignores', () => {
  const d = repo('build/\n');
  const advised = advisedScratch(d, { folders: {}, concepts: {} }, process.env);
  assert.equal(advised, 'build/scratch');
  assert.ok(gitIgnores(d, advised, process.env));
});

test('a repo that ignores neither has the install add the scratch folder, and the advice is then ignored', async () => {
  const d = repo('node_modules/\n');
  mkdirSync(join(d, 'src'));
  await sync(d, ['base'], { log: () => undefined });
  assert.ok(gitIgnores(d, advisedScratch(d, { folders: {}, concepts: {} }, process.env), process.env));
});
