// KWB-585: each worktree fetched its own copy of the framework and configured and compiled it again. Planted: a framework as a local
// git repo at a tag, a project that fetches it, two checkouts. Built through cmake-shared, neither fetches a copy of its own and the
// second compiles nothing.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { put } from '../../../packs/base/hooks/lib/files.mts';
import { declaredSources, missingFlags, readStats, tooMany } from '../../../packs/base/hooks/lib/shared-sources.mts';
import { fixture as installed } from '../../fixtures/installs.mts';
import { git, projectWith } from '../../kit-cli.mts';

// the tool runs from an install, as a project runs it
const TOOL = join(installed('cpp'), '.claude/tools/cmake-shared.mjs');
const have = (tool: string): boolean => spawnSync(tool, ['--version']).status === 0;
const UNITS = 6;

function framework(): string {
  const files: Record<string, string> = { 'CMakeLists.txt': `add_library(fw STATIC ${Array.from({ length: UNITS }, (_, i) => `u${i}.cpp`).join(' ')})\n` };
  for (let i = 0; i < UNITS; i += 1) files[`u${i}.cpp`] = `int fw_${i}() { return ${i}; }\n`;
  const dir = realpathSync(projectWith(files, 'framework-'));
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'one');
  git(dir, 'tag', 'v1.0.0');
  return dir;
}

const lists = (repo: string, extra = ''): string => [
  'cmake_minimum_required(VERSION 3.22)', 'project(p LANGUAGES CXX)', 'set(CMAKE_CXX_COMPILER_LAUNCHER ccache)', 'include(FetchContent)',
  `FetchContent_Declare(fw GIT_REPOSITORY ${repo} GIT_TAG v1.0.0 ${extra})`, 'FetchContent_MakeAvailable(fw)',
  'add_library(own STATIC own.cpp)', ''].join('\n');

test('a pinned tag is shareable; a branch and a patched fetch are not, and say why', () => {
  const dir = projectWith({ 'CMakeLists.txt': [
    'FetchContent_Declare(JUCE GIT_REPOSITORY https://example.com/j.git GIT_TAG 9.0.5 GIT_SHALLOW TRUE)',
    'FetchContent_Declare(moving GIT_REPOSITORY https://example.com/m.git GIT_TAG master)',
    'FetchContent_Declare(patched GIT_REPOSITORY https://example.com/p.git GIT_TAG v1.2 PATCH_COMMAND git apply x)',
    '# FetchContent_Declare(commented GIT_REPOSITORY https://example.com/c.git GIT_TAG v1)', ''].join('\n') }, 'decl-');
  assert.deepEqual(declaredSources(dir).map((d) => [d.name, d.why === null]), [['JUCE', true], ['moving', false], ['patched', false]]);
  assert.deepEqual(missingFlags('cmake -S . -B out', dir).map((d) => d.name), ['JUCE']);
  assert.deepEqual(missingFlags('cmake -S . -B out -DFETCHCONTENT_SOURCE_DIR_JUCE=/x', dir), []);
});

test('a build that compiled far past its change is named', () => {
  assert.deepEqual(readStats('# a\ndirect_cache_hit\n# b\ncache_miss\ndirect_cache_miss\npreprocessed_cache_hit\n'), { cached: 2, compiled: 1 });
  assert.equal(tooMany({ cached: 0, compiled: 1200, changed: 1 }), true);
  assert.equal(tooMany({ cached: 1200, compiled: 3, changed: 1 }), false);
});

test('two checkouts share one framework source, and the second compiles nothing', { skip: !(have('cmake') && have('ninja') && have('ccache')) }, () => {
  const repo = framework();
  const home = realpathSync(projectWith({}, 'machine-'));
  const env = { ...process.env, CLAUDE_PACKS_SOURCES_DIR: join(home, 'sources'), CCACHE_DIR: join(home, 'ccache'), CCACHE_BASEDIR: home, CCACHE_NOHASHDIR: '1' };
  const results: string[] = [];
  for (const name of ['first', 'second']) {
    const dir = join(home, name);
    put(join(dir, 'CMakeLists.txt'), lists(repo));
    put(join(dir, 'own.cpp'), 'int own() { return 1; }\n');
    const run = (...args: string[]) => {
      const r = spawnSync(process.execPath, [TOOL, ...args], { cwd: dir, env, encoding: 'utf8' });
      assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
      return r.stdout;
    };
    assert.match(run('configure', '-S', '.', '-B', 'out', '-G', 'Ninja'), /fw v1\.0\.0: shared source/);
    results.push(run('measure', '--', 'cmake', '--build', 'out').split('\n').find((l) => l.startsWith('compiles:')) ?? '');
    assert.equal(existsSync(join(dir, 'out/_deps/fw-src')), false);
  }
  console.log(results.join('\n'));
  assert.match(results[0] ?? '', new RegExp(`0 from the cache, ${UNITS + 1} run`));
  assert.match(results[1] ?? '', new RegExp(`${UNITS + 1} from the cache, 0 run`));
});
