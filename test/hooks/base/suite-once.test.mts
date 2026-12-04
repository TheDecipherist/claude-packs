// suite-once: the whole suite runs only when the user's prompt asks for a full run. The hook's contract, then its refusals.
import { join } from 'node:path';
import { bash, git, withLayout } from '../../fixtures/installs.mts';
import { assert, put, test } from '../../kit-cli.mts';
import { commandCase } from '../command-case.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';
import { bashAt, workProject } from '../work-project.mts';

holdsTheContract({
  hook: 'suite-once.mjs',
  dir: () => fixture('base'),
  same: (project) => ({ payload: bash('npm test', project), status: 2 }),
  worktree: commandCase('suite-once.mjs'),
});

/** A work project whose test command is `test`, with one committed file changed since: suite-once has something to judge. */
function changedProject(test: string): string {
  const dir = workProject();
  withLayout(dir, { commands: { test } });
  put(join(dir, 'a.txt'), 'one\n');
  git(dir, 'add', 'a.txt');
  git(dir, 'commit', '-qm', 'x', '--', 'a.txt');
  put(join(dir, 'a.txt'), 'two\n');
  return dir;
}

/** suite-once's exit status on `command`, run as Bash in `dir`. */
const statusIn = (dir: string) => (command: string): number | null => bashAt(dir, 'suite-once.mjs', command).status;

test('KF-23: suite-once sees the whole suite through the project\'s own wrapper', () => {
  const status = statusIn(changedProject('tools/build.sh test'));
  for (const command of ['tools/build.sh test --full-gate', 'tools/build.sh test', 'bash tools/build.sh test --full-gate', './tools/build.sh test', 'tools/build.sh test --full-gate > /tmp/log 2>&1 &', 'nohup tools/build.sh test --full-gate &']) assert.equal(status(command), 2, command);
  for (const command of ['tools/build.sh test control_input', 'tools/build.sh build', "echo 'tools/build.sh test'"]) assert.equal(status(command), 0, command);
});

test('KWB-393: a listing runs no test, after the project\'s own command and through the wrappers; a whole run is still refused', () => {
  const status = statusIn(changedProject('node .claude/tools/buildq.mjs ctest --preset dev'));
  const lists = [
    'node .claude/tools/buildq.mjs ctest --preset dev -N',
    'node .claude/tools/buildq.mjs ctest --preset dev --show-only=json-v1',
    'node .claude/tools/buildq.mjs ctest --preset dev --show-only',
    'node .claude/tools/quiet-test.mjs ctest --preset dev -N',
    'node .claude/tools/quiet-test.mjs ctest --preset dev --show-only=json-v1',
    'ctest --preset dev -N',
    'ctest --preset dev --print-labels',
    'pytest --collect-only',
    'pytest tests --co -q',
    'npm test -- --listTests',
    'npx jest --listTests',
    'go test -list .',
    'go test ./... -list .',
    'cargo test -- --list',
    'cargo test --workspace -- --list',
  ];
  for (const command of lists) assert.equal(status(command), 0, command);
  const whole = [
    'node .claude/tools/buildq.mjs ctest --preset dev',
    'node .claude/tools/buildq.mjs ctest --preset dev -j8',
    'ctest --preset dev -j8',
    'ctest --preset dev -E slow',
    'cargo test --workspace',
    'npm test',
  ];
  for (const command of whole) assert.equal(status(command), 2, command);
});
