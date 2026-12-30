// test-verdict (the base tool): its --help prints the usage and runs nothing (KWB-123: it ran the project's whole test command
// and printed a verdict about it), its --selftest runs nothing of the project's either, and a real run still gives its verdict.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { parseCtest, parsePytest } from '../../../packs/base/tools/test-verdict.mts';

const TOOL = new URL('../../../packs/base/tools/test-verdict.mjs', import.meta.url).pathname;

/** A project whose test command leaves a marker file when it runs. */
function project(): { dir: string; marker: string } {
  const dir = scratchDir('test-verdict-');
  const marker = join(dir, 'ran.marker');
  put(join(dir, '.claude', 'layout.json'), JSON.stringify({ folders: {}, concepts: {}, commands: { test: `touch ${marker}` } }));
  return { dir, marker };
}
const run = (dir: string, ...args: string[]) =>
  spawnSync(process.execPath, [TOOL, ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });

test('--help (and -h) print the usage and run no command, whatever the project says its test command is', () => {
  for (const flag of ['--help', '-h']) {
    const { dir, marker } = project();
    const r = run(dir, flag);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /usage: .*test-verdict/);
    assert.match(r.stdout, /--red/);
    assert.equal(existsSync(marker), false, `${flag} ran the project's test command`);
    assert.equal(existsSync(join(dir, '.claude', 'state', 'last-test.log')), false, `${flag} wrote a log of a run`);
  }
});

test('a plain run still runs the command, and says the runner is broken when no test ran (exit 2)', () => {
  const { dir, marker } = project();
  const r = run(dir);
  assert.equal(r.status, 2);
  assert.equal(existsSync(marker), true);
  assert.match(r.stdout, /RUNNER_BROKEN/);
});

test('a green and a red-gate run give their verdicts from the command given after --', () => {
  const { dir } = project();
  const green = run(dir, '--', 'echo "100% tests passed, 0 tests failed out of 3"');
  assert.equal(green.status, 0);
  assert.match(green.stdout, /"verdict": "GREEN"/);
  const sample = 'echo "50% tests passed, 1 tests failed out of 2"; echo "The following tests FAILED:"; echo "  2 - svf (Failed)"';
  const red = run(dir, '--red', 'svf', '--', sample);
  assert.equal(red.status, 0);
  assert.match(red.stdout, /RED_CONFIRMED/);
  const wrong = run(dir, '--red', 'other', '--', sample);
  assert.equal(wrong.status, 1);
  assert.match(wrong.stdout, /RED_GATE_FAILED/);
});

test('a pytest run gives its verdict: its summary and its FAILED rows, a red gate confirmed by the test\'s own name (KWB-351)', () => {
  const { dir } = project();
  put(join(dir, 'fake_pytest.sh'), "echo 'FAILED tests/test_bank.py::test_names - assert 1 == 2'\necho '=== 1 failed, 2 passed in 0.12s ==='\nexit 1\n");
  const red = run(dir, '--red', 'test_names', '--', 'sh', 'fake_pytest.sh');
  assert.match(red.stdout, /RED_CONFIRMED/);
  assert.equal(parsePytest('=== 3 passed in 0.10s ===')?.total, 3);
  assert.equal(parsePytest('no summary here'), null);
});

test('several words after -- run as given, with no shell, so a quoted glob reaches the program as a glob (KWB-326)', () => {
  const { dir } = project();
  put(join(dir, '.hidden1'), 'x\n');
  const r = run(dir, '--', 'printf', '[%s]', '-FA', '.*');
  const log = readFileSync(join(dir, '.claude/state/last-test.log'), 'utf8');
  assert.match(log, /\[\.\*\]/);
  assert.doesNotMatch(log, /\[\.hidden1\]/);
  assert.equal(r.status, 2);
});

test('--red with no -R and no command runs only the named tests, never the whole suite (supernova2_monitor WB-165)', () => {
  const dir = scratchDir('test-verdict-');
  const seen = join(dir, 'ran.args');
  put(join(dir, '.claude', 'layout.json'),
    JSON.stringify({ folders: {}, concepts: {}, commands: { test: `sh -c 'echo "$*" > ${seen}' sh` } }));
  run(dir, '--red', 'Unit.gate_a,Unit.gate_b');
  assert.equal(existsSync(seen), true, 'the test command never ran');
  const args = spawnSync('cat', [seen], { encoding: 'utf8' }).stdout.trim();
  assert.equal(args, '-R ^(Unit\\.gate_a|Unit\\.gate_b)$');
  // the planted case: a red run that names no test still runs the command as given (nothing to narrow to)
  const plain = run(dir, '--red', '');
  assert.notEqual(plain.status, null);
  assert.equal(spawnSync('cat', [seen], { encoding: 'utf8' }).stdout.trim(), '');
});

test('parseCtest reads the totals and the failed tests, and null when ctest said nothing', () => {
  const p = parseCtest('50% tests passed, 1 tests failed out of 2\n\nThe following tests FAILED:\n\t  2 - svf_stable_under_fm (Failed)\n');
  assert.deepEqual(p, { total: 2, failed: [{ name: 'svf_stable_under_fm', why: 'Failed' }] });
  assert.equal(parseCtest('No tests were found!!!'), null);
});

test('--selftest passes and runs no project command', () => {
  const { dir, marker } = project();
  const r = run(dir, '--selftest');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /test-verdict selftest: OK/);
  assert.equal(existsSync(marker), false);
});

// KWB-621 (vsynthgt KF-1720, KF-1843): with no commands.test it ran `ctest --test-dir build` in a worktree that builds into out/dev
test('with no test command it asks the configured build folder, the newest one, or the one named', () => {
  const dir = scratchDir('test-verdict-ctest-');
  put(join(dir, '.claude', 'layout.json'), JSON.stringify({ folders: {}, concepts: {} }));
  put(join(dir, 'out/dev/CTestTestfile.cmake'), 'add_test(one "true")\n');
  put(join(dir, 'out/dev/CMakeCache.txt'), '');
  const r = run(dir);
  assert.match(r.stdout, /GREEN/, r.stdout + r.stderr);
  assert.match(run(dir, '--test-dir', 'out/dev', '--red', 'one').stdout, /RED_GATE_FAILED/);
  const none = scratchDir('test-verdict-none-');
  put(join(none, '.claude', 'layout.json'), JSON.stringify({ folders: {}, concepts: {} }));
  const empty = run(none, '--red', 'one');
  assert.equal(empty.status, 2, empty.stdout);
  assert.match(empty.stdout, /RUNNER_BROKEN.*no configured build folder/s);
});
