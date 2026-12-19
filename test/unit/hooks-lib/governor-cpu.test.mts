// governor-cpu.mts (KWB-462): room is free CPU, not the load average. Management and security agents hold the 1-minute load near 15 on an
// 18-core machine with about 5 cores busy; the governor said "0 cores free" for hours with 13 idle. The load average stays a brake for real
// overload only (over twice the cores).
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { ask, take } from '../../../packs/base/hooks/lib/governor.mts';
import type { GovernorHost } from '../../../packs/base/hooks/lib/governor.mts';
import { busyFrom, pressure } from '../../../packs/base/hooks/lib/governor-cpu.mts';

function machine(load: number, busy: number | undefined, cores = 18): GovernorHost {
  const dir = scratchDir('cpu-');
  return { env: { CLAUDE_PACKS_GOVERNOR_DIR: join(dir, 'state'), XDG_CONFIG_HOME: join(dir, 'config') }, home: dir, cores,
    load: () => load, now: () => 1_000_000, alive: () => true, ...(busy === undefined ? {} : { busy: () => busy }) };
}

test('5 of 18 cores busy under a load average of 15: room is granted, and the line says the CPU decided', () => {
  const host = machine(15, 5);
  const a = ask(host, { kind: 'build', want: 4 });
  assert.equal(a.go, true, a.line);
  assert.equal(a.free, 8, 'the ceiling 13 less 5 busy cores');
  assert.match(a.line, /busy 5\.0 of 18 cores/);
  assert.match(a.line, /load average 15\.0 not counted/);
  const r = take(host, { kind: 'build', want: 4, pid: 1 });
  assert.equal(r.ok, true);
});

test('17 of 18 cores busy: no cores, and the wait says the CPU is busy', () => {
  const a = ask(machine(15, 17), { kind: 'build', want: 4 });
  assert.equal(a.go, false);
  assert.match(a.line, /busy 17\.0 of 18 cores/);
});

test('a load average over twice the cores is real overload: the brake holds whatever the busy count says', () => {
  const a = ask(machine(40, 5), { kind: 'build', want: 4 });
  assert.equal(a.go, false);
  assert.match(a.line, /load average 40\.0 over twice the 18 cores/);
});

test('a host that cannot sample the CPU keeps the old reading, the load average', () => {
  assert.equal(ask(machine(15, undefined), { kind: 'build', want: 4 }).go, false);
  assert.equal(ask(machine(2, undefined), { kind: 'build', want: 4 }).go, true);
});

test('the kit\'s own jobs still count: busy 5 with 8 cores held leaves none of the room', () => {
  const host = machine(15, 5);
  assert.equal(take(host, { kind: 'build', want: 8, priority: 1, pid: 1 }).ok, true);
  assert.equal(ask(host, { kind: 'build', want: 4 }).go, false);
});

test('pressure and busyFrom: the busy cores are the share of non-idle time between two samples', () => {
  const t = (idle: number, total: number): { idle: number; total: number } => ({ idle, total });
  assert.equal(busyFrom(t(0, 0), t(75, 100), 18), 18 * 0.25);
  assert.equal(busyFrom(t(5, 5), t(5, 5), 18), null, 'no time passed: no reading');
  assert.deepEqual(pressure(machine(15, 5)), { load: 5, average: 15, busy: 5, brake: false });
  assert.deepEqual(pressure(machine(15, undefined)), { load: 15, average: 15, busy: null, brake: false });
});
