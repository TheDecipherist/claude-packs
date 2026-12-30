// KWB-616 (vsynthgt KF-1860): generators ran on every build and one touched file recompiled 68. A real cmake project with a Python
// generator: declared properly it passes; with a module left out of DEPENDS, a SYMBOLIC output, or a step that always runs, it is red.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { fixture } from '../../fixtures/installs.mts';

const TOOL = join(fixture('cpp'), '.claude/tools/build-idle.mjs');
const NO_TOOLS = ['ninja', 'cmake', 'c++', 'python3'].some((t) => spawnSync(t, ['--version']).status !== 0) ? 'no cmake, ninja, compiler or python here' : false;

const GEN = `import sys\nimport helper\ntext = '#define N %d\\n' % helper.N\ntry:\n    old = open(sys.argv[1]).read()\nexcept OSError:\n    old = None\nif old != text:\n    open(sys.argv[1], 'w').write(text)\n`;
const DECLARED = 'add_custom_command(OUTPUT gen.h COMMAND python3 ${CMAKE_SOURCE_DIR}/gen.py gen.h DEPENDS gen.py helper.py)\n';

/** A project whose main.cpp includes a generated header, configured and built. */
function built(rules: string): { src: string; out: string } {
  const src = scratchDir('idle-');
  put(join(src, 'CMakeLists.txt'), 'cmake_minimum_required(VERSION 3.20)\nproject(g CXX)\n' + rules +
    'add_executable(g main.cpp ${CMAKE_BINARY_DIR}/gen.h)\ntarget_include_directories(g PRIVATE ${CMAKE_BINARY_DIR})\n');
  put(join(src, 'main.cpp'), '#include "gen.h"\nint main() { return N; }\n');
  put(join(src, 'gen.py'), GEN);
  put(join(src, 'helper.py'), 'N = 0\n');
  const out = join(src, 'out');
  for (const args of [['-S', src, '-B', out, '-G', 'Ninja'], ['--build', out, '--target', 'g']]) {
    const r = spawnSync('cmake', args, { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  }
  return { src, out };
}

const judge = (at: { src: string; out: string }): { status: number | null; said: string } => {
  const r = spawnSync('node', [TOOL, at.out, '--touch', join(at.src, 'main.cpp')], { encoding: 'utf8' });
  return { status: r.status, said: r.stdout + r.stderr };
};

test('a generator that declares its inputs: nothing to do when nothing changed, one compile for one file', { skip: NO_TOOLS }, () => {
  const r = judge(built(DECLARED));
  assert.equal(r.status, 0, r.said);
});

test('planted: a module left out of DEPENDS, a SYMBOLIC output, a step that always runs', { skip: NO_TOOLS }, () => {
  const undeclared = judge(built(DECLARED.replace(' helper.py)', ')')));
  assert.equal(undeclared.status, 1, undeclared.said);
  assert.match(undeclared.said, /RED inputs: gen\.h does not declare .*helper\.py/);
  const symbolic = judge(built(DECLARED + 'set_source_files_properties(${CMAKE_BINARY_DIR}/gen.h PROPERTIES SYMBOLIC TRUE)\n'));
  assert.equal(symbolic.status, 1, symbolic.said);
  assert.match(symbolic.said, /RED restat: gen\.h/);
  const always = judge(built(DECLARED + 'add_custom_target(stamp ALL COMMAND ${CMAKE_COMMAND} -E true)\n'));
  assert.equal(always.status, 1, always.said);
  assert.match(always.said, /RED idle: /);
});

test('a folder with no build is not judged', () => {
  const r = spawnSync('node', [TOOL, scratchDir('idle-none-')], { encoding: 'utf8' });
  assert.equal(r.status, 2, r.stdout);
});
