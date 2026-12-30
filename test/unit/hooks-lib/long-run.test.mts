// lib/long-run.mts (KWB-582): which run is a long one (CTest's recorded cost, or what the same command did last time), the hold
// while the load is high, and the CPU a run took, read from the shell's `times`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { cpuSecondsOf, holdWhileLoaded, longRun, remember, timed } from '../../../packs/base/hooks/lib/long-run.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { readFileSync } from 'node:fs';
import type { GovernorHost } from '../../../packs/base/hooks/lib/governor-budget.mts';

const costs = (rows: string): string => {
  const dir = scratchDir('long-run-');
  put(join(dir, 'Testing', 'Temporary', 'CTestCostData.txt'), `${rows}\n---\nfailed one\n`);
  return dir;
};
const why = (args: readonly string[], store: string = scratchDir('long-store-')): string | null => longRun(args, '.', '/p', store);

test('a ctest is long by a matched test of 5 minutes or a sum of 10, also behind quiet-test; -R and -E narrow it', () => {
  const dir = costs('a.quick 4 2\nb.slow 2 400\nc.mid 1 250\nd.mid 1 250\ne.mid 1 250');
  assert.match(why(['ctest', '--test-dir', dir]) ?? '', /b\.slow/);
  assert.match(why(['node', '.claude/tools/quiet-test.mjs', 'ctest', `--test-dir=${dir}`, '-R', 'slow']) ?? '', /b\.slow/);
  assert.match(why(['ctest', '--test-dir', dir, '-R', 'mid']) ?? '', /750 s/);
  assert.equal(why(['ctest', '--test-dir', dir, '-R', 'quick']), null);
  assert.equal(why(['ctest', '--test-dir', dir, '-R', 'mid|slow', '-E', 'slow|c\\.']), null);
  assert.equal(why(['ctest', '--test-dir', scratchDir('none-')]), null, 'no record: not known slow');
  assert.equal(why(['cmake', '--build', dir]), null);
});

test('a run that was long, or took more than its share, is long the next time; one that was neither is forgotten', () => {
  const store = scratchDir('long-store-');
  const cmd = ['python3', 'gate.py'];
  assert.equal(why(cmd, store), null);
  remember(store, '/p/.claude/worktrees/x', cmd, { seconds: 120, cpu: 840 }, 1);
  assert.match(why(cmd, store) ?? '', /7\.0 cores on a share of 1/, 'a worktree\'s run is the project\'s');
  remember(store, '/p', cmd, { seconds: 120, cpu: 100 }, 1);
  assert.equal(why(cmd, store), null);
  remember(store, '/p', cmd, { seconds: 700, cpu: 100 }, 4);
  assert.match(why(cmd, store) ?? '', /700 s/);
  remember(store, '/p', ['quick'], { seconds: 5, cpu: 40 }, 1);
  assert.equal(why(['quick'], store), null, 'seconds of work are never held');
});

test('a long run is held until the load is under half the ceiling, saying so', () => {
  const loads = [12, 9, 2];
  let at = 0;
  const host: GovernorHost = { env: { CLAUDE_PACKS_GOVERNOR_DIR: scratchDir('long-gov-') }, home: scratchDir('long-home-'), cores: 10,
    load: () => loads[0] ?? 0, now: () => at, alive: () => true };
  const said: string[] = [];
  holdWhileLoaded(host, '/p', 'editor.reach took 3600 s', (l) => { said.push(l); }, (ms) => { at += ms; loads.shift(); });
  assert.deepEqual(loads, [2], 'released at load 2, under half of 7');
  assert.equal(said.length, 1, 'said once, not at every look');
  assert.match(said[0] ?? '', /^buildq: held: editor\.reach took 3600 s; load 12\.0/);
});

test('the CPU a command took is read from the shell, and its exit status is kept', () => {
  const file = join(scratchDir('long-times-'), 'times');
  const command = timed(['node', '-e', 'const end = Date.now() + 400; while (Date.now() < end); process.exit(3)'], file);
  const [program = '', ...rest] = command;
  assert.equal(spawnSync(program, rest).status, 3);
  assert.ok(cpuSecondsOf(readFileSync(file, 'utf8')) >= 0.2);
  assert.equal(cpuSecondsOf('0m0.010s 0m0.020s\n1m2.500s 0m1.500s\n'), 64);
});
