// KWB-615 (vsynthgt KF-1863): a project with CONFIGURE_DEPENDS globs answers `ninja -n` with "Re-running CMake" and nothing else, so
// every build, one with no work too, was sized as a whole one and waited for four cores. A real cmake project, built once.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, rmSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { WHOLE_BUILD_CORES, floorFor, stepsOf } from '../../../packs/base/hooks/lib/build-steps.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';

const NO_TOOLS = ['ninja', 'cmake', 'c++'].some((t) => spawnSync(t, ['--version']).status !== 0) ? 'no cmake, ninja or compiler here' : false;

function globProject(): { src: string; out: string } {
  const src = scratchDir('glob-');
  put(join(src, 'CMakeLists.txt'), 'cmake_minimum_required(VERSION 3.20)\nproject(g CXX)\nfile(GLOB S CONFIGURE_DEPENDS src/*.cpp)\nadd_executable(g ${S})\n');
  put(join(src, 'src/main.cpp'), 'int main() { return 0; }\n');
  for (const n of ['b', 'c', 'd', 'e']) put(join(src, `src/${n}.cpp`), `int ${n}() { return 1; }\n`);
  const out = join(src, 'out');
  for (const args of [['-S', src, '-B', out, '-G', 'Ninja'], ['--build', out, '--target', 'g']]) {
    const r = spawnSync('cmake', args, { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  }
  return { src, out };
}

test('a glob project is sized: no work is 0, one touched file is 1 core, a changed glob counts as a whole build', { skip: NO_TOOLS }, () => {
  const { src, out } = globProject();
  const args = ['cmake', '--build', out, '--target', 'g'];
  assert.equal(stepsOf(['--target', 'g'], out, process.env), 0, 'nothing changed');
  assert.equal(floorFor(args, out, process.env), 0);
  utimesSync(join(src, 'src/b.cpp'), new Date(), new Date(Date.now() + 2000));
  assert.equal(stepsOf(['--target', 'g'], out, process.env), 1, 'one compile; its link is not counted');
  assert.equal(floorFor(args, out, process.env), 1);
  put(join(src, 'src/f.cpp'), 'int f() { return 1; }\n');
  assert.equal(floorFor(args, out, process.env), WHOLE_BUILD_CORES, 'the glob changed: a configure is due');
  assert.equal(existsSync(join(out, '.buildq-count.ninja')), false, 'the count leaves no file behind');
  rmSync(src, { recursive: true, force: true });
});
