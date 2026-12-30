// KWB-590: the disk filled every few days and there was no one safe cleanup. `clean` reports and deletes nothing; `clean --apply`
// takes the build folders of idle worktrees outside the reuse pool and old scratch nothing names. Planted: a base, a pooled, an
// idle, a dirty, an unpushed and a busy worktree, one another build reads from, scratch named, tracked, new and old.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, realpathSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { cleanCommand } from '../../../lib/kit-clean.mts';
import { census, causeLines } from '../../../packs/base/hooks/lib/build-census.mts';
import { measure, watchDisk } from '../../../packs/base/hooks/lib/disk-watch.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { git, projectWith } from '../../kit-cli.mts';

const NOBODY = { rows: [], cwds: new Map<number, string>() };
const LATER = Date.now() + 30 * 86_400_000;   // every planted scratch file is 30 days old then

const worktree = (dir: string, name: string): string => join(dir, '.claude/worktrees', name);

function built(at: string, when: number): void {
  for (const f of ['out/dev/build.ninja', 'out/dev/CMakeCache.txt', 'out/dev/obj/a.o']) put(join(at, f), 'x');
  utimesSync(join(at, 'out/dev/build.ninja'), when, when);
}

function project(): string {
  const dir = realpathSync(projectWith({
    '.claude/layout.json': JSON.stringify({ folders: {}, guards: { disk: { keepBuilt: 1 } } }), '.gitignore': 'out/\n.claude/worktrees/\n',
    'notes.md': 'the probe in out/scratch/named/bench.cpp, and the run log keep-me.log\n',
  }, 'clean-'));
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '.claude/layout.json', '.gitignore', 'notes.md');
  git(dir, 'commit', '-q', '-m', 'one');
  git(dir, 'init', '-q', '--bare', '-b', 'main', `${dir}.hub.git`);
  git(dir, 'remote', 'add', 'origin', `${dir}.hub.git`);
  git(dir, 'push', '-q', 'origin', 'main');
  for (const [at, name] of ['base', 'idle', 'idle2', 'source', 'dirty', 'unpushed', 'busy', 'pooled'].entries()) {
    git(dir, 'worktree', 'add', '-q', worktree(dir, name), '-b', `work/${name}`, 'main');
    put(join(worktree(dir, name), `${name}.txt`), name);
    git(worktree(dir, name), 'add', `${name}.txt`);
    git(worktree(dir, name), 'commit', '-q', '-m', name);
    if (name !== 'unpushed') git(worktree(dir, name), 'push', '-q', 'origin', `work/${name}`);
    built(worktree(dir, name), 1000 + at * 1000);
  }
  put(join(worktree(dir, 'dirty'), 'new.txt'), 'uncommitted');
  // the pooled build reads a fetched source out of another worktree's build
  put(join(worktree(dir, 'pooled'), 'out/dev/CMakeCache.txt'), `FETCHCONTENT_SOURCE_DIR_JUCE:PATH=${worktree(dir, 'source')}/out/dev/_deps/juce\n`);
  for (const f of ['out/scratch/old.bin', 'out/scratch/named/bench.cpp', 'out/scratch/keep-me.log', 'out/scratch/trial/build.ninja']) put(join(dir, f), 'x');
  return dir;
}

const clean = (dir: string, apply: boolean): string => {
  const said: string[] = [];
  const busy = { rows: [], cwds: new Map([[4242, worktree(dir, 'busy')]]) };
  assert.equal(cleanCommand(dir, (line) => said.push(String(line)), { apply, now: LATER, processes: () => busy, cache: () => null }), 0);
  return said.join('\n');
};

const BUILD = 'out/dev/obj/a.o';
const holds = (dir: string, name: string): boolean => existsSync(join(worktree(dir, name), BUILD));
const NAMES = ['base', 'idle', 'idle2', 'source', 'dirty', 'unpushed', 'busy', 'pooled'];

test('clean reports every worktree and deletes nothing', () => {
  const dir = project();
  const said = clean(dir, false);
  assert.match(said, /idle: build [\d.]+ GB, work\/idle, not landed, idle/);
  assert.match(said, /dirty: .*not idle \(it holds uncommitted work\)/);
  assert.match(said, /unpushed: .*not idle \(its HEAD is not pushed\)/);
  assert.match(said, /busy: .*not idle \(a process runs in it \(pid 4242\)\)/);
  assert.match(said, /pooled: .*in the reuse pool/);
  assert.match(said, /would remove 2 scratch item\(s\)/);
  assert.match(said, /nothing was deleted/);
  assert.deepEqual(NAMES.filter((n) => !holds(dir, n)), []);
  assert.equal(existsSync(join(dir, 'out/scratch/old.bin')), true);
});

test('--apply clears idle builds oldest first and old unnamed scratch, and nothing with work, a process, the pool or a reader', () => {
  const dir = project();
  const said = clean(dir, true);
  assert.deepEqual(NAMES.filter((n) => !holds(dir, n)), ['idle', 'idle2']);
  assert.ok(said.indexOf('cleared .claude/worktrees/idle/') < said.indexOf('cleared .claude/worktrees/idle2/'), said);
  assert.match(said, /kept \.claude\/worktrees\/source\/out\/dev: another build reads from it/);
  assert.equal(existsSync(join(dir, 'out/scratch/old.bin')), false);
  assert.equal(existsSync(join(dir, 'out/scratch/trial')), false, 'a build folder in the scratch goes whole');
  assert.equal(existsSync(join(dir, 'out/scratch/named/bench.cpp')), true, 'a tracked file names it by path');
  assert.equal(existsSync(join(dir, 'out/scratch/keep-me.log')), true, 'a tracked file names it by name');
  assert.match(said, /freed [\d.]+ GB/);
});

test('scratch younger than the setting stays', () => {
  const dir = project();
  const said: string[] = [];
  cleanCommand(dir, (l) => said.push(String(l)), { apply: true, processes: () => NOBODY, cache: () => null });
  assert.equal(existsSync(join(dir, 'out/scratch/old.bin')), true);
});

/** A build folder of three targets, two of them compiling the same object. */
function targets(): string {
  const folder = scratchDir('census-');
  for (const [name, object, size] of [['editor_test_a', 'src/Editor.cpp.o', 40_000], ['editor_test_b', 'src/Editor.cpp.o', 40_000], ['dsp', 'src/Dsp.cpp.o', 100]] as const) {
    put(join(folder, 'CMakeFiles', `${name}.dir`, object), 'x'.repeat(size));
  }
  return folder;
}

test('the census counts the targets, names the largest and the object compiled again', () => {
  const folder = targets();
  const c = census(folder);
  assert.equal(c.targets, 3);
  assert.deepEqual(c.largest.map((t) => t.name).slice(0, 2).sort(), ['editor_test_a', 'editor_test_b']);
  assert.equal(c.shared, 1);
  assert.equal(c.most?.targets, 2);
  assert.match(causeLines(folder).join('\n'), /3 CMake targets[\s\S]*Editor\.cpp\.o, in 2 targets/);
});

test('build output past its limit is said once a session; under it, never', () => {
  const dir = realpathSync(projectWith({ '.claude/layout.json': JSON.stringify({ folders: {}, guards: { disk: { warnGb: 0 } } }), 'out/dev/CMakeCache.txt': 'x' }, 'watch-'));
  const env = { CLAUDE_PACKS_CACHE_DIR: scratchDir('watch-cache-') };
  let started = 0;
  const watch = (session: string): string => watchDisk({ env, session, main: dir, start: () => { started += 1; } });
  assert.equal(watch('s1'), '', 'not measured yet');
  assert.equal(started, 1, 'a measure is started behind it');
  measure(dir, env);
  assert.match(watch('s1'), /build output is [\d.]+ GB in 1 folder\(s\)[\s\S]*kit\.mjs clean/);
  assert.equal(watch('s1'), '');
  assert.match(watch('s2'), /disk-watch/);
  put(join(dir, '.claude/layout.json'), JSON.stringify({ folders: {} }));
  assert.equal(watch('s3'), '', 'under 150 GB');
});

/** A build folder in which one source is compiled by `count` targets. */
function compiledBy(count: number, dirOf: (at: number) => string = () => ''): string {
  const folder = scratchDir('census-many-');
  for (let at = 0; at < count; at += 1) put(join(folder, dirOf(at), 'CMakeFiles', `plant_${at}.dir`, 'src/app/Editor.cpp.o'), 'x');
  return folder;
}

const RECORD = '.claude/skills/build-preflight/build-speed-and-size.md';

test('KWB-591: one source in 60 targets is named, with the rule and the record; 8 targets are not', () => {
  const said = causeLines(compiledBy(60)).join('\n');
  assert.match(said, /1 source\(s\) are compiled by more than 8 targets \(Editor\.cpp\.o in 60\)/);
  assert.match(said, /cpp-a-plant-compiles-only-its-file/);
  assert.ok(said.includes(RECORD), said);
  assert.doesNotMatch(causeLines(compiledBy(8)).join('\n'), /cpp-a-plant-compiles-only-its-file/);
});

test('KWB-591: sources of the same name in different folders are different sources', () => {
  assert.equal(census(compiledBy(12, (at) => `tests/t${at}`)).shared, 0);
});

test('KWB-591: the watch says a missed target under the total limit, and names the record', () => {
  const said = (layout: object, targets: number): string => {
    const dir = realpathSync(projectWith({ '.claude/layout.json': JSON.stringify({ folders: {}, ...layout }), 'out/dev/CMakeCache.txt': 'x' }, 'watch-many-'));
    for (let at = 0; at < targets; at += 1) put(join(dir, 'out/dev/CMakeFiles', `plant_${at}.dir`, 'src/Editor.cpp.o'), 'x');
    const env = { CLAUDE_PACKS_CACHE_DIR: scratchDir('watch-cache-') };
    measure(dir, env);
    return watchDisk({ env, session: 's1', main: dir, start: () => undefined });
  };
  const many = said({}, 60);
  assert.match(many, /a build target is missed[\s\S]*Editor\.cpp\.o in 60/);
  assert.ok(many.includes(RECORD), many);
  const big = said({ guards: { disk: { folderGb: 0 } } }, 1);
  assert.match(big, /a build folder is [\d.]+ GB, over 0\.0 GB/);
  assert.ok(big.includes(RECORD), big);
  assert.equal(said({}, 1), '');
});

test('KWB-591: the record ships beside the build-preflight skill, which points at it', () => {
  const at = new URL('../../../packs/cpp/skills/build-preflight/', import.meta.url);
  assert.match(readFileSync(new URL('build-speed-and-size.md', at), 'utf8'), /# Build speed and size/);
  assert.match(readFileSync(new URL('SKILL.md', at), 'utf8'), /build-speed-and-size\.md/);
});
