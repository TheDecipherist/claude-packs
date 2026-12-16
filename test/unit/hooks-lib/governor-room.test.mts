// governor-room.mts (KWB-438): how much of the machine a whole build may take, by who is using it. Away: all of it. At the machine with one
// project working: 80 %. With more working: the same third as before. Everything else a project runs keeps the normal budget.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { ask, free, inFlight, take } from '../../../packs/base/hooks/lib/governor.mts';
import type { GovernorHost } from '../../../packs/base/hooks/lib/governor.mts';
import { ceilingNow, projectKey, useOf, type MachineUse } from '../../../packs/base/hooks/lib/governor-room.mts';
import { toJson } from '../../../packs/base/hooks/lib/json.mts';

function machine(use: MachineUse, load = 0): GovernorHost {
  const dir = scratchDir('room-');
  return { env: { CLAUDE_PACKS_GOVERNOR_DIR: join(dir, 'state'), XDG_CONFIG_HOME: join(dir, 'config') }, home: dir, cores: 18,
    load: () => load, now: () => 1_000_000, alive: () => true, use: () => use };
}
const WHOLE = { kind: 'build', upTo: 6, atLeast: 4, grow: true, project: '/p/a' } as const;
const coresFor = (host: GovernorHost, more: object = {}): number => {
  const r = take(host, { ...WHOLE, pid: 1, ...more });
  return r.ok ? r.grant.slots : 0;
};
const A = projectKey('/p/a'), B = projectKey('/p/b'), C = projectKey('/p/c');

test('nobody at the machine: a build alone takes all of it, and projects working side by side share it', () => {
  assert.equal(coresFor(machine({ away: true, projects: [A] })), 18);
  assert.equal(coresFor(machine({ away: true, projects: [A, B] })), 9);
  assert.equal(coresFor(machine({ away: true, projects: [A, B, C, 'd', 'e'] })), 6, 'never under what it gets by day');
});

test('somebody at the machine: one project working takes 80 % less what is busy, more than one the usual third', () => {
  assert.equal(coresFor(machine({ away: false, projects: [A] })), 14);
  assert.equal(coresFor(machine({ away: false, projects: [A] }, 5)), 9);
  assert.equal(coresFor(machine({ away: false, projects: [A, B] })), 6);
  assert.equal(coresFor(machine({ away: false, projects: [B] })), 6, 'the one asking counts as working');
});

test('only a whole build with no cores or priority of its own grows, and a budget the user set is kept', () => {
  const away: MachineUse = { away: true, projects: [A] };
  assert.equal(coresFor(machine(away), { grow: false }), 6);
  assert.equal(coresFor(machine(away), { priority: 0.3 }), 3);
  const host = machine(away);
  put(join(String(host.env['XDG_CONFIG_HOME']), 'claude-packs', 'governor.json'), toJson({ budget: 8 }));
  assert.equal(coresFor(host), 6);
});

test('a build that took the machine never holds up the rest: a small job passes it with two cores, and no job is paused for its load', () => {
  const host = machine({ away: true, projects: [A] }, 18);
  host.load = () => 0;
  const big = take(host, { ...WHOLE, pid: 1 });
  assert.ok(big.ok);
  host.load = () => 18;
  const small = take(host, { kind: 'build', upTo: 6, atLeast: 1, pid: 2 });
  assert.equal(small.ok && small.grant.slots, 2);
  assert.equal(ask(host, { kind: 'agent', want: 1 }).go, true);
  assert.equal(ask(host, { kind: 'test', want: 3 }).go, false, 'a test run waits for its cores');
  assert.equal(take(host, { kind: 'build', upTo: 6, atLeast: 1, pid: 3 }).ok, true);
  assert.equal(take(host, { kind: 'build', upTo: 6, atLeast: 1, pid: 4 }).ok, false, 'four cores pass, no more');
  assert.equal(ceilingNow(host, inFlight(host).jobs), 18);
  free(host, big.grant.id);
  assert.equal(ceilingNow(host, inFlight(host).jobs), 13);
});

test('a project is counted once: its worktrees are it, and only sessions written to in the last ten minutes', () => {
  assert.equal(projectKey('/p/a/.claude/worktrees/x'), A);
  const home = scratchDir('room-home-');
  put(join(home, '.claude', 'projects', '-p-a', 's.jsonl'), '{}');
  put(join(home, '.claude', 'projects', '-p-a--claude-worktrees-x', 's.jsonl'), '{}');
  assert.deepEqual(useOf({ HOME: home }, 'linux', Date.now()).projects, [A]);
  assert.deepEqual(useOf({ HOME: home }, 'linux', Date.now() + 11 * 60_000).projects, []);
  assert.equal(useOf({ HOME: home }, 'linux', Date.now()).away, false, 'a machine that cannot say is taken to have somebody at it');
});
