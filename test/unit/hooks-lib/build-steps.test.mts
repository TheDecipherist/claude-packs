// build-steps.mts (KWB-438): a whole build asks for cores worth starting on, a small rebuild never waits for them. The size comes from a
// real ninja file, dry run, so nothing here is built.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { WHOLE_BUILD_CORES, floorFor } from '../../../packs/base/hooks/lib/build-steps.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';

const NO_NINJA = spawnSync('ninja', ['--version']).status === 0 ? false : 'no ninja on this machine';

/** A build folder whose `all` is `steps` files and whose `one` is a single file. */
function folderOf(steps: number): string {
  const dir = scratchDir('steps-');
  const outs = Array.from({ length: steps }, (_, i) => `o${i}`);
  put(join(dir, 'build.ninja'), ['rule touch', '  command = touch $out', ...outs.map((o) => `build ${o}: touch`),
    `build all: phony ${outs.join(' ')}`, 'build one: phony o0', 'default all', ''].join('\n'));
  return dir;
}

test('a build of four steps or more waits for its cores; one of fewer, or one small target of a big folder, does not', { skip: NO_NINJA }, () => {
  const big = folderOf(9), small = folderOf(3);
  assert.equal(floorFor(['cmake', '--build', big], big, process.env), WHOLE_BUILD_CORES);
  assert.equal(floorFor(['ninja', '-C', big], big, process.env), WHOLE_BUILD_CORES);
  assert.equal(floorFor(['cmake', '--build', small], small, process.env), 1);
  assert.equal(floorFor(['cmake', '--build', big, '--target', 'one', '-j', '8'], big, process.env), 1);
});

test('a size nobody can say counts as a whole build; a configure and a job with no build folder start on any core', () => {
  const empty = scratchDir('steps-none-');
  assert.equal(floorFor(['make', '-C', empty], empty, process.env), WHOLE_BUILD_CORES);
  assert.equal(floorFor(['cmake', '-B', empty], empty, process.env), 1);
  assert.equal(floorFor(['sh', '-c', 'true'], null, process.env), 1);
});
