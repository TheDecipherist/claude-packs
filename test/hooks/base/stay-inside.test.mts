// stay-inside: a write outside the project is refused (exit 2, the session goes on: KWB-223, 47ce4ba3, which left these tests
// expecting the old `continue: false` stop); a write into another project passes. On by default in base (the user, 2026-11-14:
// "hard-stop is not an opt in").
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { assert, fresh, hookRun, readFileSync, test, writeFileSync } from '../../kit-cli.mts';
import { git } from '../../fixtures/installs.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';

const dir = (): string => fixture('base');
const write = (file_path: string): Record<string, unknown> => ({ hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path, content: 'x\n' } });
const stopped = (r: { status: number | null; stdout: string }): boolean => r.status === 2 && !r.stdout.includes('"continue":false');

holdsTheContract({ hook: 'stay-inside.mjs', dir, same: () => ({ payload: write('/tmp/stay-inside-contract.py'), status: 2 }) });

test('stay-inside: a write or a shell redirect to /tmp stops the session; one inside the project does not', () => {
  const project = dir();
  assert.equal(stopped(hookRun(project, 'stay-inside.mjs', write('/tmp/scan.py'))), true);
  assert.equal(stopped(hookRun(project, 'stay-inside.mjs', { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: "cat > /tmp/scan.py <<'E'\nprint(1)\nE" } })), true);
  assert.equal(stopped(hookRun(project, 'stay-inside.mjs', write(join(project, 'tools/scan.py')))), false);
});

test('stay-inside: a write into another git repository is updating that project, and passes', () => {
  const other = fresh('stay-inside-other-');
  git(other, 'init', '-q');
  writeFileSync(join(other, 'README.md'), '# other\n');
  assert.equal(stopped(hookRun(dir(), 'stay-inside.mjs', write(join(other, 'notes.md')))), false);
});

test('stay-inside is on in a base install with nothing enabled', () => {
  assert.equal(stopped(hookRun(dir(), 'stay-inside.mjs', write('/tmp/x.py'))), true);
});

test('stay-inside: the build\'s own plugin copy for a host gate passes only with the owner\'s yes, and only that bundle (KWB-next, WB-10)', () => {
  const project = dir();
  const home = fresh('stay-inside-home-');
  const env = { HOME: home };
  const copy = write(join(home, 'Library/Audio/Plug-Ins/Components/Unit.component/Contents/Info.plist'));
  assert.equal(stopped(hookRun(project, 'stay-inside.mjs', copy, env)), true, 'no yes in the layout: the copy stops');
  const layoutFile = join(project, '.claude/layout.json');
  const layout = JSON.parse(readFileSync(layoutFile, 'utf8')) as Record<string, unknown>;
  writeFileSync(layoutFile, JSON.stringify({ ...layout, guards: { stayInside: { pluginCopies: ['Unit.component'] } } }));
  assert.equal(stopped(hookRun(project, 'stay-inside.mjs', copy, env)), false, 'the named bundle passes');
  const other = write(join(home, 'Library/Audio/Plug-Ins/Components/Other.component/x'));
  assert.equal(stopped(hookRun(project, 'stay-inside.mjs', other, env)), true, 'a bundle not named stops');
});

test("stay-inside's selftest starts few processes, so load cannot push it past doctor's limit (KWB-600)", () => {
  const scratch = fresh('stay-inside-count-');
  const log = join(scratch, 'spawned');
  const spy = join(scratch, 'spy.cjs');
  writeFileSync(log, '');
  writeFileSync(spy, `const cp = require('node:child_process'); const real = cp.spawnSync;
cp.spawnSync = function (...a) { require('node:fs').appendFileSync(${JSON.stringify(log)}, a[0] + '\\n'); return real.apply(this, a); };
require('node:module').syncBuiltinESMExports();
`);
  const hook = resolve('packs/base/hooks/stay-inside.mjs');
  const r = spawnSync(process.execPath, [hook, '--selftest'], { encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: `--require ${spy}` } });
  assert.equal(r.status, 0, r.stderr);
  const gits = readFileSync(log, 'utf8').split('\n').filter((l) => /(^|\/)git$/.test(l));
  assert.ok(gits.length <= 25, `${gits.length} git processes`);
  assert.equal(gits.includes('git'), false, 'a git started by name goes through the macOS launcher, slow under load (KWB-536)');
});
