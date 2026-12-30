// KWB-598: a test's input cache (slow oracle runs, hours to make again) went with a disk cleanup: untracked, old, and named by no file
// but as a path part or a pattern. Planted: build/runs-1 read by a tracked test, caches read as path parts, by a pattern and by their
// parent, one the layout names, committed evidence, and build output nothing reads, which still goes.
import assert from 'node:assert/strict';
import { existsSync, realpathSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { cleanCommand } from '../../../lib/kit-clean.mts';
import { pruneBuilds } from '../../../lib/kit-prune.mts';
import { judgeDelete } from '../../../packs/base/hooks/lib/delete-guard.mts';
import { put } from '../../../packs/base/hooks/lib/files.mts';
import { git, projectWith } from '../../kit-cli.mts';

const LATER = Date.now() + 30 * 86_400_000;

/** What stays: each file, and the tracked file that reads it (or what else keeps it). */
const KEPT = {
  'build/runs-1/out.tsv': 'tests/read_runs.py',
  'build/joined-2/out.tsv': 'tests/test_joined.py',
  'build/cmake-runs-3/out.tsv': 'tests/Gates.cmake',
  'build/waves-7/a.raw': 'tools/waves.py',
  'build/globbed_4/a.raw': 'tools/waves.py',
  'build/cache/deep/a.bin': 'tools/waves.py',
  'build/rel/inner-runs/a.bin': 'tools/waves.py',
  'build/by-hand/a.bin': 'layout.json guards.disk.keep',
  'out/scratch/by-hand/a.bin': 'layout.json guards.disk.keep',
  'build/rel/evidence/untracked.log': 'committed evidence',
  'build/evidence/W1/cpu.json': '',
} as const;
const GOES = ['build/unread-9/a.bin', 'build/rel/a.o', 'build/a.o', 'out/scratch/old.bin'];

const READERS: Record<string, string> = {
  'tests/read_runs.py': 'ROWS = open("build/runs-1/out.tsv")\n',
  'tests/test_joined.py': 'RUNS = ROOT / "build" / "joined-2"\n',
  'tests/Gates.cmake': '# made once into the ignored build folder\nset(RUNS "${TREE_RUNS_DIR}/cmake-runs-3")\n',
  'tools/waves.py': 'for d in glob("build/waves-*"): pass\nB = ROOT / "build"\nB.glob("globbed_*")\nC = "build/cache"\nI = "build/rel/inner-runs"\n',
  'notes.md': 'build/unread-9 was a trial\n',
};

/** A repo whose worktree `idle` has landed, holds a build tree at build/ (and one at build/rel) with the caches in it, and is older
 *  than the one the pool keeps. */
function project(): { dir: string; idle: string } {
  const layout = { folders: {}, guards: { disk: { keepBuilt: 1, keep: ['build/by-hand', 'out/scratch/by-hand'] } } };
  const dir = realpathSync(projectWith({ '.claude/layout.json': JSON.stringify(layout), '.gitignore': 'out/\nbuild/\n.claude/worktrees/\n', ...READERS }, 'kept-'));
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '.claude/layout.json', '.gitignore', ...Object.keys(READERS));
  put(join(dir, 'build/rel/evidence/proof.txt'), 'proof');
  git(dir, 'add', '-f', 'build/rel/evidence/proof.txt');
  git(dir, 'commit', '-q', '-m', 'one');
  git(dir, 'init', '-q', '--bare', '-b', 'main', `${dir}.hub.git`);
  git(dir, 'remote', 'add', 'origin', `${dir}.hub.git`);
  const trees = ['idle', 'pooled'].map((name) => join(dir, '.claude/worktrees', name));
  for (const tree of trees) {
    const name = tree.split('/').pop() ?? '';
    git(dir, 'worktree', 'add', '-q', tree, '-b', `work/${name}`, 'main');
    git(tree, 'commit', '-q', '--allow-empty', '-m', name);
    git(tree, 'push', '-q', 'origin', `work/${name}`);
    git(dir, 'merge', '-q', '--no-ff', '-m', `land ${name}`, `work/${name}`);
    for (const f of ['build/build.ninja', 'build/CMakeCache.txt', 'build/a.o', 'build/rel/build.ninja', 'build/rel/CMakeCache.txt', 'build/rel/a.o']) put(join(tree, f), 'x');
    if (name === 'idle') utimesSync(join(tree, 'build/build.ninja'), 1000, 1000);   // the older one: not in the pool of one
  }
  git(dir, 'push', '-q', 'origin', 'main');
  const idle = trees[0] ?? '';
  for (const f of [...Object.keys(KEPT), ...GOES]) put(join(idle, f), 'x');
  return { dir, idle };
}

const clean = (dir: string, apply: boolean): string => {
  const said: string[] = [];
  cleanCommand(dir, (l) => said.push(String(l)), { apply, now: LATER, processes: () => ({ rows: [], cwds: new Map() }), cache: () => null });
  return said.join('\n');
};
const missing = (idle: string): string[] => Object.keys(KEPT).filter((f) => !existsSync(join(idle, f)));
const left = (idle: string): string[] => GOES.filter((f) => existsSync(join(idle, f)));

test('clean --apply keeps a build folder a tracked test reads, and takes what nothing reads', () => {
  const { dir, idle } = project();
  clean(dir, true);
  assert.deepEqual(missing(idle), []);
  assert.deepEqual(left(idle), []);
});

test('the report names each kept cache with its size and its reader, and deletes nothing', () => {
  const { dir, idle } = project();
  const said = clean(dir, false);
  assert.match(said, /kept cache \.claude\/worktrees\/idle\/build\/runs-1 \(\d+\.\d GB\): read by tests\/read_runs\.py/);
  for (const [file, reader] of Object.entries(KEPT)) {
    if (!reader) continue;
    const folder = file.slice(0, file.lastIndexOf('/')).replace(/\/deep$/, '');
    assert.ok(said.split('\n').some((l) => l.startsWith('kept cache ') && l.includes(`/idle/${folder}`) && l.includes(reader)), `${folder}: ${said}`);
  }
  assert.doesNotMatch(said, /kept cache \S*unread-9/);
  assert.deepEqual(left(idle), GOES);
});

test('prune-builds keeps them too and says so', () => {
  const { dir, idle } = project();
  const said: string[] = [];
  assert.equal(pruneBuilds(dir, {}, false, (l) => said.push(String(l)), false, () => null), 0);
  assert.deepEqual(missing(idle), []);
  assert.deepEqual(left(idle), ['out/scratch/old.bin'], 'prune-builds leaves scratch alone');
  assert.match(said.join('\n'), /kept cache .*build\/runs-1 \(.*read by tests\/read_runs\.py/);
});

test('the delete guard refuses a kept cache or a folder over it, lets other build output go, and takes the user\'s own words', () => {
  const { dir } = project();
  const judge = (command: string, prompt = '') => judgeDelete(command, { root: dir, cwd: dir, home: undefined }, () => prompt, process.env);
  const idle = '.claude/worktrees/idle';
  for (const command of [`rm -rf ${idle}/build/runs-1`, `rm -rf ${idle}/build/runs-1/out.tsv`, `rm -rf ${idle}/build`, `cd ${idle} && rm -rf build/joined-2`]) {
    assert.match(judge(command) ?? '', /input cache[\s\S]*read(s)? /, command);
  }
  assert.equal(judge(`rm -rf ${idle}/build/unread-9`), null);
  assert.equal(judge(`rm -rf ${idle}/build/runs-1`, 'Yes, delete the test cache.'), null);
});
