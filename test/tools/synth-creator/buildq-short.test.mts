// buildq under a full machine (KWB-692, vsynthgt KF-1939): test runs held every slot and a one-file rebuild waited 559 s, its quick start
// and the two-minute floor both cut to the slots left open. A short build starts at once whatever runs, any build's wait is bounded and
// a wait that reaches the bound is logged with its cause, and --status names who holds the slots. Planted: 8 cores, every slot taken.
import { chmodSync, cpSync } from 'node:fs';
import { assert, fresh, join, readFileSync, spawnSync, test } from '../../kit-cli.mts';
import { put } from '../../../packs/base/hooks/lib/files.mts';
import { plantGovernorJobs } from '../../governor-plant.mts';
import { fixture } from '../../fixtures/installs.mts';

const TOOL = join(fixture('synth-creator'), '.claude/tools/buildq.mjs');
const config = fresh('buildq-short-config-');
put(join(config, 'claude-packs', 'governor.json'), JSON.stringify({ budget: 0.8, ceiling: 0.8 }));
const BIN = fresh('buildq-short-bin-');
for (const tool of ['cmake', 'make']) {
  put(join(BIN, tool), '#!/bin/sh\necho built\n');
  chmodSync(join(BIN, tool), 0o755);
}
const envOf = (governor: string): NodeJS.ProcessEnv => ({ ...process.env, XDG_CONFIG_HOME: config, CLAUDE_PACKS_GOVERNOR_DIR: governor,
  CLAUDE_PACKS_GOVERNOR_CORES: '8', CLAUDE_PACKS_GOVERNOR_LOAD: '20', BUILDQ_PRIORITY: 'normal', CLAUDE_PROJECT_DIR: governor });

/** A governor folder whose six slots are all held: a compile of another project and a test run. */
function full(): string {
  const governor = fresh('buildq-full-');
  plantGovernorJobs(governor, [
    { pid: process.pid, slots: 2, kind: 'build', project: '/work/other', command: 'cmake --build out/dev' },
    { pid: process.pid, slots: 4, kind: 'test', project: '/work/synth', command: 'python3 judge.py' },
  ]);
  return governor;
}
const folderWith = (governor: string, steps: number): void => {
  const outs = Array.from({ length: steps }, (_, i) => `o${i}`);
  put(join(governor, 'out', 'build.ninja'), ['rule cc', '  command = true', ...outs.map((o) => `build ${o}: cc`), ''].join('\n'));
};
const buildq = (governor: string, args: readonly string[]) =>
  spawnSync('node', [TOOL, ...args], { encoding: 'utf8', env: envOf(governor), cwd: governor, timeout: 8000 });

test('a build of four compiles starts at once while a compile and a test hold every slot, the machine loaded (KWB-692)', () => {
  const governor = full();
  folderWith(governor, 4);
  const began = Date.now();
  const r = buildq(governor, [join(BIN, 'cmake'), '--build', 'out']);
  assert.ok(Date.now() - began < 5000, 'started within 5 s');
  assert.equal(r.stdout.trim(), 'built', r.stderr);
  assert.match(r.stderr, /buildq: 2 jobs/);
});

test('a dry run builds nothing, so it starts at once however big the build (KWB-692)', () => {
  const governor = full();
  folderWith(governor, 40);
  const r = buildq(governor, ['ninja', '-C', 'out', '-n']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /a dry run builds nothing/);
});

test('--status names each running job\'s lane, project and command (KWB-692)', () => {
  const r = buildq(full(), ['--status']);
  assert.match(r.stdout, /^6 of 6 slots taken/);
  assert.match(r.stdout, /build lane: 2 slots, pid \d+, \/work\/other: cmake --build out\/dev/);
  assert.match(r.stdout, /test lane: 4 slots, pid \d+, \/work\/synth: python3 judge\.py/);
});

/** A planted clock's speed: the two-minute bound passes in under a second. */
const FAST = 200;

test('a whole build waits no longer than the bound, and the wait is logged with its cause (KWB-692)', async () => {
  const governor = full();
  const tool = (await import(TOOL)) as typeof import('../../../packs/synth-creator/tools/buildq.mts');
  const env = envOf(governor);
  const began = Date.now();
  const passed = (): number => (Date.now() - began) * FAST;
  // the holders "end" after eight planted minutes, so a wait with no bound ends too and fails the test below
  const host = { env, home: governor, cores: 8, load: () => 20, now: () => began + passed(), alive: () => passed() < 8 * 60_000 };
  const status = tool.run([join(BIN, 'make'), '-s'], { env, cwd: governor, pid: process.pid, platform: 'linux' }, host);
  assert.equal(status, 0);
  assert.ok(passed() < 6 * 60_000, 'granted at the bound, not when a slot frees');
  const logged = readFileSync(join(governor, 'waits.log'), 'utf8');
  assert.match(logged, /waited \d+ s .*make -s/);
  assert.match(logged, /slots in use|over the ceiling/);
  assert.match(logged, /python3 judge\.py/);
});

test('a worktree on an older kit builds through the main checkout\'s newer buildq (KWB-694)', () => {
  const governor = full();
  const main = fresh('buildq-main-');
  put(join(main, '.git', 'worktrees', 'old', 'commondir'), '../..\n');
  put(join(main, '.claude', 'claude-packs.lock.json'), '{"kit":"9.0.0"}\n');
  put(join(main, '.claude', 'tools', 'buildq.mjs'), 'console.log(`newer ${process.argv.slice(2).join(" ")}`);\n');
  const old = join(main, 'old');
  put(join(old, '.git'), 'gitdir: ../.git/worktrees/old\n');
  cpSync(join(fixture('synth-creator'), '.claude'), join(old, '.claude'), { recursive: true });
  put(join(old, '.claude', 'claude-packs.lock.json'), '{"kit":"1.0.0"}\n');
  const r = spawnSync('node', [join(old, '.claude', 'tools', 'buildq.mjs'), 'make', '-s'],
    { encoding: 'utf8', env: envOf(governor), cwd: old, timeout: 8000 });
  assert.equal(r.stdout.trim(), 'newer make -s', r.stderr);
});
