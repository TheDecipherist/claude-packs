// buildq (synth-creator's tool): the machine-wide build queue every heavy job goes through, on the load governor since W8.8 item 2 (its
// own slot folders retired). The governor has its own unit test (test/unit/hooks-lib/governor.test.mts); this one runs the installed
// tool on a governor folder of its own with 4 planted cores and a planted machine budget of half of them (2 slots; never the machine
// owner's own governor.json, KWB-539), an idle planted load and priority 1 (the whole budget may be
// granted to one build), so no test waits on the machine's real
// jobs or load. First test for the command (W5).
import { spawn } from 'node:child_process';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { assert, fresh, join, readFileSync, spawnSync, test } from '../../kit-cli.mts';
import { put } from '../../../packs/base/hooks/lib/files.mts';
import { plantGovernorJob } from '../../governor-plant.mts';
import { fixture } from '../../fixtures/installs.mts';

const TOOL = join(fixture('synth-creator'), '.claude/tools/buildq.mjs');
/** A machine's settings folder whose governor budget is this share of the cores. */
const configOf = (budget: number): string => {
  const dir = fresh('buildq-config-');
  put(join(dir, 'claude-packs', 'governor.json'), JSON.stringify({ budget }));
  return dir;
};
const HALF = configOf(0.5);
const envOf = (governor: string, config: string = HALF): NodeJS.ProcessEnv =>
  ({ ...process.env, XDG_CONFIG_HOME: config, CLAUDE_PACKS_GOVERNOR_DIR: governor, CLAUDE_PACKS_GOVERNOR_CORES: '4', CLAUDE_PACKS_GOVERNOR_LOAD: '0', CLAUDE_PACKS_PRIORITY: '1',
    BUILDQ_PRIORITY: 'normal', CLAUDE_PROJECT_DIR: governor });   // the build's hooks.log lines go to the test's own folder
/** The tool run on its own governor folder, the way a project's build-guard runs it. */
const buildq = (governor: string, args: readonly string[]) => spawnSync('node', [TOOL, ...args], { encoding: 'utf8', env: envOf(governor) });

test('--status says how many of the governor\'s slots are taken, none on a fresh machine', () => {
  const r = buildq(fresh('buildq-'), ['--status']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '0 of 2 slots taken');
});

test('the slots are the machine\'s budget of its cores, not a fixed share (KWB-539)', () => {
  const r = spawnSync('node', [TOOL, '--status'], { encoding: 'utf8', env: envOf(fresh('buildq-budget-'), configOf(0.75)) });
  assert.equal(r.stdout.trim(), '0 of 3 slots taken');
});

test('a job runs on a grant, keeps its own exit status, and gives the grant back', () => {
  const governor = fresh('buildq-run-');
  const ok = buildq(governor, ['sh', '-c', 'exit 0']);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(buildq(governor, ['sh', '-c', 'exit 5']).status, 5, 'the status is the command\'s own');
  assert.equal(buildq(governor, ['--status']).stdout.trim(), '0 of 2 slots taken', 'both slots are free again');
});

// supernova2_monitor WB-11: doctor judged hooks by the time the project's build took from them; the build's window is in hooks.log
test('a build writes its start and its end to the project\'s hooks.log, keyed by its pid, failed or not', () => {
  const governor = fresh('buildq-window-');
  mkdirSync(join(governor, '.claude'));   // a project of the kit's has its .claude folder; the log goes in it
  assert.equal(buildq(governor, ['sh', '-c', 'exit 3']).status, 3);
  const rows = readFileSync(join(governor, '.claude', 'hooks.log'), 'utf8').trim().split('\n').map((l) => l.split('\t'));
  assert.deepEqual(rows.map((r) => [r[1], r[2]]), [['Build', 'build-start'], ['Build', 'build-end']]);
  assert.equal(rows[0]?.[5], rows[1]?.[5], 'the end names the start\'s pid');
  assert.match(rows[0]?.[5] ?? '', /^\d+$/);
});

test('a job is started with the cores it was granted: CLAUDE_PACKS_TEST_CORES and the CMake level', () => {
  const r = buildq(fresh('buildq-env-'), ['sh', '-c', 'echo "$CLAUDE_PACKS_TEST_CORES $CMAKE_BUILD_PARALLEL_LEVEL"']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '2 2', 'alone, a build takes its whole budget of 2');
});

test('a grant held by a live owner counts as taken, and a dead owner\'s grant is taken back', () => {
  const governor = fresh('buildq-slots-');
  plantGovernorJob(governor, process.pid, 1);
  assert.match(buildq(governor, ['--status']).stdout, /1 of 2 slots taken/);
  plantGovernorJob(governor, 999999, 2);
  assert.equal(buildq(governor, ['sh', '-c', 'exit 0']).status, 0, 'the dead owner\'s slots are used, never waited on');
  assert.match(buildq(governor, ['--status']).stdout, /0 of 2 slots taken/, 'the dead owner does not count');
});

/** A job through the tool that logs its start and end, a second apart, to `log`. */
const logged = (governor: string, log: string, command: (line: string) => string[]) => (name: string): Promise<number | null> =>
  new Promise((done) => {
    const line = `echo "${name} start" >> ${log}; sleep 1; echo "${name} end" >> ${log}`;
    spawn('node', [TOOL, ...command(line)], { env: envOf(governor), stdio: 'ignore' }).on('exit', (code) => { done(code); });
  });

/** Two jobs whose budgets each fill their lane's slots: the first ends before the second starts. */
const oneAfterTheOther = async (command: (line: string) => string[]): Promise<void> => {
  const governor = fresh('buildq-two-');
  const log = join(governor, 'log');
  const job = logged(governor, log, command);
  assert.deepEqual(await Promise.all([job('a'), job('b')]), [0, 0]);
  const lines = readFileSync(log, 'utf8').trim().split('\n');
  assert.match(lines[1] ?? '', /end$/, `the first ends before the second starts: ${lines.join(', ')}`);
};

test('two test runs whose budgets fill the slots run one after the other, never together', async () => {
  await oneAfterTheOther((line) => ['sh', '-c', line]);
});

test('two builds still queue against each other by the build lane\'s cap (KWB-662)', async () => {
  const bin = fresh('buildq-make-');
  put(join(bin, 'make'), '#!/bin/sh\nfor word in "$@"; do last=$word; done\nexec sh -c "$last"\n');
  chmodSync(join(bin, 'make'), 0o755);
  await oneAfterTheOther((line) => [join(bin, 'make'), line]);
});

// KWB-662 (vsynthgt KF-1934): test runs held every slot and a one-file rebuild waited 160 s for them
test('a build starts at once while a long test run holds every slot, on a quiet machine and a loaded one (KWB-662)', () => {
  for (const load of ['0', '4']) {
    const governor = fresh('buildq-lane-');
    const env = { ...envOf(governor), CLAUDE_PACKS_GOVERNOR_LOAD: load };
    plantGovernorJob(governor, process.pid, 2, 'test');
    const bin = fresh('buildq-lane-bin-');
    put(join(bin, 'cmake'), '#!/bin/sh\necho built\n');
    chmodSync(join(bin, 'cmake'), 0o755);
    // one step to do, as ninja counts it: a rebuild of one file, not a whole build
    put(join(governor, 'out', 'build.ninja'), 'rule cc\n  command = true\nbuild one.o: cc\n');
    const r = spawnSync('node', [TOOL, join(bin, 'cmake'), '--build', 'out'], { encoding: 'utf8', env, cwd: governor, timeout: 5000 });
    assert.equal(r.stdout.trim(), 'built', `load ${load}: ${r.stderr}`);
    assert.match(r.stderr, /1 build running/, 'a test run is not counted as a build');
  }
});

// KWB-406: bandwarp W9 started a second `cmake --build --preset dev` in one checkout while the first ran; with a slot free for
// each, both ran and the link failed on an object file the other overwrote. Each job here takes one of the two slots, so only the
// folder can keep them apart: one folder, one after the other; two folders, side by side.
test('two builds of one build folder run one after the other; builds of two folders run together', async () => {
  const governor = fresh('buildq-folder-');
  const log = join(governor, 'log');
  for (const folder of ['one', 'two']) {
    mkdirSync(join(governor, folder));
    writeFileSync(join(governor, folder, 'Makefile'), `all:\n\t@echo "$(N) start" >> ${log}; sleep 1; echo "$(N) end" >> ${log}\n`);
  }
  const job = (folder: string, name: string): Promise<number | null> => new Promise((done) => {
    const child = spawn('node', [TOOL, 'make', '-s', '-C', join(governor, folder), `N=${name}`],
      { env: { ...envOf(governor), BUILDQ_CORES: '1' }, stdio: 'ignore' });
    child.on('exit', (code) => { done(code); });
  });
  const ends = (): string[] => readFileSync(log, 'utf8').trim().split('\n').map((l) => l.split(' ')[1] ?? '');
  assert.deepEqual(await Promise.all([job('one', 'a'), job('one', 'b')]), [0, 0]);
  assert.deepEqual(ends(), ['start', 'end', 'start', 'end'], 'one folder: the second waits for the first');
  writeFileSync(log, '');
  assert.deepEqual(await Promise.all([job('one', 'c'), job('two', 'd')]), [0, 0]);
  assert.deepEqual(ends(), ['start', 'start', 'end', 'end'], 'two folders: side by side');
});

// KWB-582 (vsynthgt KF-1820): two builds let in at once loaded the machine to 15-20, since neither was told its share. On a
// planted 8-core machine: stand-ins for cmake, ninja, make and ctest on the PATH print what they were handed.
const EIGHT = configOf(0.8);
const BIN = fresh('buildq-bin-');
for (const tool of ['cmake', 'ninja', 'make', 'ctest']) {
  put(join(BIN, tool), '#!/bin/sh\necho "ran $* level=$CMAKE_BUILD_PARALLEL_LEVEL"\n');
  chmodSync(join(BIN, tool), 0o755);
}
const eight = (governor: string, load = '0'): NodeJS.ProcessEnv => ({ ...envOf(governor, EIGHT), CLAUDE_PACKS_GOVERNOR_CORES: '8',
  CLAUDE_PACKS_GOVERNOR_LOAD: load, BUILDQ_CORES: '16', PATH: `${BIN}:${process.env['PATH'] ?? ''}` });
/** The tool with `builds` builds running, its own counted: the others planted with one core each. */
const among = (builds: number, args: readonly string[]) => {
  const governor = fresh('buildq-share-');
  if (builds === 2) plantGovernorJob(governor, process.pid, 1);
  return spawnSync('node', [TOOL, ...args], { encoding: 'utf8', cwd: governor, env: eight(governor) });
};

test('one build is given its share as a job count on its command line, and the count is said (KWB-582)', () => {
  const r = among(1, ['cmake', '--build', 'out']);
  assert.equal(r.stdout.trim(), 'ran --build out --parallel 6 level=6', r.stderr);
  assert.match(r.stderr, /buildq: 6 jobs .*8 cores, 1 build running/);
});

test('with two builds running each is given (cores - 1) / 2: cmake, ninja, make and a wrapper\'s environment (KWB-582)', () => {
  const r = among(2, ['cmake', '--build', 'out', '--', '-k']);
  assert.equal(r.stdout.trim(), 'ran --build out --parallel 3 -- -k level=3', r.stderr);
  assert.match(r.stderr, /buildq: 3 jobs .*2 builds running/);
  assert.equal(among(2, ['ninja', 'x']).stdout.trim(), 'ran -j3 x level=3');
  assert.equal(among(2, ['make', 'x']).stdout.trim(), 'ran -j3 x level=3');
  assert.equal(among(2, ['sh', '-c', 'echo $CMAKE_BUILD_PARALLEL_LEVEL']).stdout.trim(), '3');
});

test('a command that names a lower job count keeps it; a higher one or a bare --parallel gets the share (KWB-582)', () => {
  const low = among(2, ['cmake', '--build', 'out', '--parallel', '2']);
  assert.equal(low.stdout.trim(), 'ran --build out --parallel 2 level=3', low.stderr);
  assert.match(low.stderr, /buildq: 2 jobs/);
  assert.equal(among(2, ['cmake', '--build', 'out', '--', '-j2']).stdout.trim(), 'ran --build out -- -j2 level=3');
  assert.equal(among(2, ['ninja', '-j1']).stdout.trim(), 'ran -j1 level=3');
  assert.equal(among(2, ['cmake', '--build', 'out', '-j', '16']).stdout.trim(), 'ran --build out -j 3 level=3');
  assert.equal(among(2, ['cmake', '--build', 'out', '--parallel']).stdout.trim(), 'ran --build out --parallel 3 level=3');
});

/** A build folder whose ctest recorded this test as taking `seconds`. */
const testFolder = (seconds: number): string => {
  const dir = fresh('buildq-cost-');
  put(join(dir, 'Testing', 'Temporary', 'CTestCostData.txt'), `editor.reach 3 ${seconds}\n---\n`);
  return dir;
};

test('a ctest known slow is held while the load is high, and says why; a quick one and a quiet machine start (KWB-582)', async () => {
  const slow = testFolder(3600);
  const run = (folder: string, load: string) => spawnSync('node', [TOOL, 'ctest', '--test-dir', folder, '-R', 'editor'],
    { encoding: 'utf8', env: eight(fresh('buildq-long-'), load), timeout: 4000 });
  assert.match(run(testFolder(2), '4').stdout, /^ran --test-dir/, 'a quick test starts at this load');
  assert.match(run(slow, '0').stdout, /^ran --test-dir/, 'a slow test starts on a quiet machine');
  const held = run(slow, '4');
  assert.equal(held.stdout, '', 'the slow test is not started at this load');
  assert.match(held.stderr, /buildq: held: .*editor\.reach.*load 4\.0/);
});

test('no command says how to use it and exits 2', () => {
  const r = buildq(fresh('buildq-usage-'), []);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage: node \.claude\/tools\/buildq\.mjs/);
});

// KWB-615: a build with no work takes no slot, so it never waits behind the builds that hold them all
test('a build ninja has no work for starts at once and takes no cores, every slot taken', () => {
  const governor = fresh('buildq-idle-');
  const folder = fresh('buildq-idle-build-');
  put(join(folder, 'build.ninja'), 'build all: phony\ndefault all\n');
  plantGovernorJob(governor, process.pid, 2);
  const r = spawnSync('node', [TOOL, 'ninja', '-C', folder], { encoding: 'utf8', env: envOf(governor), timeout: 30_000 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /nothing to build, so it starts at once and takes no cores/);
});
