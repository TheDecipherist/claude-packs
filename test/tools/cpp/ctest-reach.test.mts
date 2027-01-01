// KWB-567: the C++ form of test-changed. A real CMake and Ninja project is configured and built here, so what the tool reads
// (CTestTestfile.cmake, ninja's inputs and dependency log, compile_commands.json) is what those programs write today.
import { appendFileSync, assert, execFileSync, fresh, git, join, mkdirSync, spawnSync, test, writeFileSync } from '../../kit-cli.mts';
import { fixture as installed } from '../../fixtures/installs.mts';

// the tool runs from an install, as a project runs it
const TOOL = join(installed('cpp'), '.claude/tools/ctest-reach.mjs');

for (const program of ['cmake', 'ninja', 'python3', 'c++']) {
  if (spawnSync(program, ['--version']).status !== 0) throw new Error(`${program} is not on this machine: ctest-reach cannot be proved without it`);
}

const FILES: Readonly<Record<string, string>> = {
  'CMakeLists.txt': [
    'cmake_minimum_required(VERSION 3.20)', 'project(fixture CXX)', 'set(CMAKE_EXPORT_COMPILE_COMMANDS ON)', 'enable_testing()',
    'foreach(name one two)', '  add_executable(${name} src/${name}.cpp)', '  target_include_directories(${name} PRIVATE include)',
    '  add_test(NAME unit.${name} COMMAND ${name})', 'endforeach()',
    // a source file CMake re-reads is a target of build.ninja too, and no program inside the build folder (KWB-698)
    'set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS ${CMAKE_SOURCE_DIR}/design/table.json)',
    'find_program(PY python3 REQUIRED)', 'add_test(NAME "script (python)" COMMAND ${PY} ${CMAKE_SOURCE_DIR}/tests/check.py)',
    // a runner handed the program it judges by its path (so CMake records no build dependency), and a file it writes, which is no target
    'add_test(NAME handed COMMAND ${PY} ${CMAKE_SOURCE_DIR}/tests/run.py ${CMAKE_BINARY_DIR}/one --out=${CMAKE_BINARY_DIR}/result.txt --table=${CMAKE_SOURCE_DIR}/design/table.json)', '',
  ].join('\n'),
  '.gitignore': '__pycache__/\n',
  'include/shared.h': '#include "deep.h"\n',
  'include/deep.h': '#pragma once\n',
  'src/one.cpp': '#include <shared.h>\nint main() { return 0; }\n',
  'src/two.cpp': '#include "shared.h"\nint main() { return 0; }\n',
  'tests/run.py': 'import sys\n',
  'tests/check.py': 'import sys\nimport helper\n',
  'tools/helper.py': 'VALUE = 1\n',
  'design/table.json': '{}\n',
  'README.md': 'fixture\n',
};

function fixture(build: 'built' | 'configured'): string {
  const dir = fresh('ctest-reach-');
  for (const [path, text] of Object.entries(FILES)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '.');
  git(dir, 'commit', '-qm', 'start');
  execFileSync('cmake', ['-S', dir, '-B', join(dir, 'out'), '-G', 'Ninja'], { stdio: 'pipe' });
  if (build === 'built') execFileSync('cmake', ['--build', join(dir, 'out'), '--target', 'one', 'two'], { stdio: 'pipe' });
  return dir;
}

const reach = (dir: string, ...args: string[]) => spawnSync('node', [TOOL, 'out', 'main', ...args], { cwd: dir, encoding: 'utf8' });
const names = (dir: string, ...args: string[]): string[] => {
  const done = reach(dir, ...args);
  assert.equal(done.status, 0, done.stderr);
  return done.stdout.split('\n').filter(Boolean);
};
const touched = (dir: string, path: string): string[] => {
  git(dir, 'checkout', '-q', '--', '.');
  appendFileSync(join(dir, path), path.endsWith('.py') || path.endsWith('.md') ? '# x\n' : '// x\n');
  return names(dir);
};

test('a built project: each change reaches the tests made of it, and no others', () => {
  const dir = fixture('built');
  assert.deepEqual(names(dir), [], 'nothing changed; the untracked build folder is not a change');
  assert.deepEqual(touched(dir, 'include/shared.h'), ['handed', 'unit.one', 'unit.two']);
  assert.deepEqual(touched(dir, 'include/deep.h'), ['handed', 'unit.one', 'unit.two']);
  assert.deepEqual(touched(dir, 'src/one.cpp'), ['handed', 'unit.one']);
  assert.deepEqual(touched(dir, 'tools/helper.py'), ['script (python)']);
  assert.deepEqual(touched(dir, 'README.md'), []);
});

test('a committed change on a branch counts, --why names the files and --batch gives ctest -R patterns', () => {
  const dir = fixture('built');
  git(dir, 'checkout', '-qb', 'work');
  appendFileSync(join(dir, 'include/shared.h'), '// x\n');
  appendFileSync(join(dir, 'tests/check.py'), '# x\n');
  git(dir, 'commit', '-qm', 'change', '--', 'include/shared.h', 'tests/check.py');
  assert.deepEqual(names(dir, '--why', 'unit.one'), ['include/shared.h']);
  assert.deepEqual(names(dir, '--batch', '2'), ['^(handed|script \\(python\\))$', '^(unit\\.one|unit\\.two)$']);
  const listed = names(dir, '--batch', '2').flatMap((pattern) =>
    execFileSync('ctest', ['--test-dir', join(dir, 'out'), '-N', '-R', pattern], { encoding: 'utf8' }).match(/Test +#\d+: .*/g) ?? []);
  assert.equal(listed.length, 4, 'ctest takes every pattern and selects each test once');
});

test('a source not compiled yet: its includes are read, nested ones too', () => {
  const dir = fixture('configured');
  assert.deepEqual(touched(dir, 'include/deep.h'), ['handed', 'unit.one', 'unit.two']);
  assert.deepEqual(touched(dir, 'src/two.cpp'), ['unit.two']);
});

test('a changed CMake file that no test is made of is said, not dropped', () => {
  const dir = fixture('configured');
  appendFileSync(join(dir, 'CMakeLists.txt'), '# x\n');
  const done = reach(dir);
  assert.equal(done.status, 0, done.stderr);
  assert.match(done.stderr, /not measured: CMakeLists\.txt/);
});

test('what cannot be measured is refused, never an empty answer', () => {
  const dir = fixture('configured');
  const cases: readonly (readonly [readonly string[], RegExp])[] = [
    [['nowhere', 'main'], /no build\.ninja/],
    [['out', 'no-such-ref'], /no-such-ref/],
    [['out', 'main', '--why', 'absent'], /no test named absent/],
    [['out', 'main', '--batch', 'many'], /usage/],
    [['out'], /usage/],
  ];
  for (const [args, said] of cases) {
    const done = spawnSync('node', [TOOL, ...args], { cwd: dir, encoding: 'utf8' });
    assert.equal(done.status, 2, `${args.join(' ')}: ${done.stdout}${done.stderr}`);
    assert.match(done.stderr, said);
  }
});

test('KWB-638: a dependency log longer than one string can hold is still read', () => {
  const dir = fixture('built');
  const bin = fresh('ctest-reach-ninja-');
  const real = execFileSync('/bin/sh', ['-c', 'command -v ninja'], { encoding: 'utf8' }).trim();
  // 600 MB: past the longest string Node holds (about 512 MB), as a large tree's `ninja -t deps` is
  writeFileSync(join(bin, 'ninja'), [
    '#!/bin/sh', `if [ "$2" = deps ]; then "${real}" "$@"; line="    /none/$(printf 'x%.0s' $(seq 1000))"`,
    'printf "big.o: #deps 1\\n"; yes "$line" | head -n 600000; exit 0; fi', `exec "${real}" "$@"`, '',
  ].join('\n'), { mode: 0o755 });
  appendFileSync(join(dir, 'include/deep.h'), '// x\n');
  const done = spawnSync('node', [TOOL, 'out', 'main'], { cwd: dir, encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env['PATH'] ?? ''}` } });
  assert.equal(done.status, 0, done.stderr.slice(0, 600));
  assert.deepEqual(done.stdout.split('\n').filter(Boolean).sort(), ['handed', 'unit.one', 'unit.two']);
});
