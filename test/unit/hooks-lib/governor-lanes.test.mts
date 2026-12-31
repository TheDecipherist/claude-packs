// governor-lanes.mts (KWB-662, vsynthgt KF-1934): compiles have their own slots apart from test runs, on a planted 18-core machine
// (10 slots, ceiling 13, 14 cores grantable), and a short compile starts whatever the load while no other compile runs.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { laneOf } from '../../../packs/base/hooks/lib/build-steps.mts';
import { scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { inFlight, queueUp, take } from '../../../packs/base/hooks/lib/governor.mts';
import type { GovernorHost, TakeRequest } from '../../../packs/base/hooks/lib/governor.mts';
import { FLOOR_WAIT_MS } from '../../../packs/base/hooks/lib/governor-policy.mts';
import { Pauser, QUICK_SPARED_MS } from '../../../packs/base/hooks/resident/governor-pause.mts';

const START_MS = 1_000_000;

/** A planted machine whose load and clock a test moves. */
function planted(): GovernorHost & { loaded: (n: number) => void; at: (ms: number) => void } {
  const dir = scratchDir('governor-lanes-');
  let now = START_MS;
  let load = 0;
  return {
    env: { CLAUDE_PACKS_GOVERNOR_DIR: join(dir, 'state'), XDG_CONFIG_HOME: join(dir, 'config') },
    home: dir, cores: 18, alive: () => true,
    load: () => load, loaded: (n) => { load = n; },
    now: () => now, at: (ms) => { now = START_MS + ms; },
  };
}

const slotsOf = (host: GovernorHost, request: TakeRequest): number => {
  const r = take(host, request);
  return r.ok ? r.grant.slots : 0;
};
const tests = (pid: number): TakeRequest => ({ kind: 'test', want: 10, priority: 1, pid });
const compile = (pid: number): TakeRequest => ({ kind: 'build', upTo: 6, quick: true, pid });

test('test runs holding the whole budget leave the compile lane open, up to the cores that may be granted at all', () => {
  const host = planted();
  assert.equal(slotsOf(host, tests(1)), 10);
  host.at(10 * 60_000);
  assert.equal(slotsOf(host, { kind: 'build', upTo: 6, pid: 2 }), 4, '14 grantable less the 10 the tests hold');
  assert.equal(slotsOf(host, { kind: 'test', want: 1, priority: 1, pid: 3 }), 0, 'the test lane is full');
});

test('a short compile starts on 2 cores under a load over the ceiling, whatever else runs (KWB-692)', () => {
  const host = planted();
  host.loaded(17);
  assert.equal(slotsOf(host, { kind: 'build', upTo: 6, pid: 1 }), 0, 'a whole build still waits');
  assert.equal(slotsOf(host, { kind: 'test', want: 1, quick: true, pid: 2 }), 0, 'a test run never passes the load');
  assert.equal(slotsOf(host, compile(3)), 2);
  assert.equal(slotsOf(host, compile(4)), 2, 'another compile running holds no short one up');
});

test('a short compile starts with every grantable slot held, and a whole build at the two-minute bound (KWB-692)', () => {
  const host = planted();
  assert.equal(slotsOf(host, tests(1)), 10);
  host.at(10 * 60_000);
  assert.equal(slotsOf(host, { kind: 'build', upTo: 6, pid: 2 }), 4);
  assert.equal(slotsOf(host, compile(3)), 2, 'no slot is open, and it starts');
  const ticket = queueUp(host, { kind: 'build', upTo: 6, pid: 4 });
  const whole = { kind: 'build', upTo: 6, atLeast: 4, pid: 4, ticket } as const;
  host.at(10 * 60_000 + FLOOR_WAIT_MS - 1);
  assert.equal(slotsOf(host, whole), 0);
  host.at(10 * 60_000 + FLOOR_WAIT_MS);
  assert.equal(slotsOf(host, whole), 2, 'the bound holds with every slot taken');
});

test('the watchdog leaves a short compile running while it is young, and pauses it after', () => {
  const host = planted();
  assert.equal(slotsOf(host, { ...tests(1), want: 2, pgid: 101 }), 2);
  host.at(1000);
  host.loaded(17);
  assert.equal(slotsOf(host, { ...compile(2), pgid: 102 }), 2);
  const paused: number[] = [];
  const pauser = new Pauser({ host, self: process.pid, log: () => {}, signal: (pgid) => { paused.push(pgid); }, holdMs: 0 });
  pauser.observe();
  assert.deepEqual(paused, [], 'only the oldest job and the young compile run');
  host.at(1000 + QUICK_SPARED_MS);
  pauser.observe();
  assert.deepEqual(paused, [102]);
  assert.equal(inFlight(host).jobs.length, 2);
});

test('a compile or a link is the build lane, a test run of any tool the test lane', () => {
  const build = ['cmake --build out', 'cmake --preset dev', 'ninja -C out app', 'make -j4', 'xcodebuild -scheme App', 'cargo build',
    'nice -n 10 ninja'];
  const run = ['ctest --test-dir out', 'cmake --build out --target test', 'make check', 'xcodebuild test -scheme App', 'cargo test',
    'python3 judge.py', 'node --test', 'node .claude/tools/quiet-test.mjs python3 judge.py', 'out/dev/engine_test', 'cmake -P x.cmake'];
  for (const line of build) assert.equal(laneOf(line.split(' ')), 'build', line);
  for (const line of run) assert.equal(laneOf(line.split(' ')), 'test', line);
});
