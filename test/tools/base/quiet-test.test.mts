// 1.2.0: tests stop reaching the user's desktop. On a build a gate run by hand opened its window on the real display for half
// a minute at a time, and the same happened on macOS, so the settings live in one script and a skill sends every run through it.
import { chmodSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { KIT, assert, fresh, join, readFileSync, spawnSync, test, writeFileSync } from '../../kit-cli.mts';
import { QUIET_ENV, plan } from '../../../packs/base/tools/quiet-test.mts';

const TOOL = join(KIT, 'packs/base/tools/quiet-test.mjs');

function fakeXvfb(): string {
  const dir = fresh('xvfb-');
  const tool = join(dir, 'xvfb-run');
  writeFileSync(tool, '#!/bin/sh\necho "virtual display: $*"\nshift\nexec "$@"\n');
  chmodSync(tool, 0o755);
  return dir;
}

const run = (args: readonly string[], env: Record<string, string>) => spawnSync('node', [TOOL, ...args], { encoding: 'utf8', env });

test('a job count cut to the machine share is said, with the setting that sets the budget, and an uncut one says nothing (KWB-325)', () => {
  const env = { PATH: process.env.PATH, BUILDQ_CORES: '6' };
  const cut = plan(['ctest', '-j', '8'], env, 'darwin');
  assert.match(cut.said ?? '', /8 as \d/);
  assert.match(cut.said ?? '', /guards\.buildq\.cores/);
  assert.equal(plan(['ctest', '-j', '1'], env, 'darwin').said, undefined);
});

test('on Linux with a display, a window goes to a virtual one, and Wayland is not left open beside it', () => {
  // the plan for Linux, asked on whatever system runs the suite: the real tool on a Mac takes macOS's road (KWB-158's sweep)
  const env = { PATH: `${fakeXvfb()}:${process.env.PATH}`, DISPLAY: ':0', WAYLAND_DISPLAY: 'wayland-0' };
  const done = plan(['sh', '-c', 'true'], env, 'linux');
  const command = done.command ?? [];
  const at = command.indexOf('xvfb-run');
  assert.ok(at >= 0 && command[at + 1] === '-a', `the command goes through xvfb-run -a: ${command.join(' ')}`);
  assert.equal(done.env?.WAYLAND_DISPLAY, undefined, 'Wayland is not left open beside it');
  assert.equal(done.env?.QUIET_TEST, '1');
});

test('the command keeps its own exit code', () => {
  assert.equal(run(['sh', '-c', 'exit 7'], { PATH: `${fakeXvfb()}:${process.env.PATH}`, DISPLAY: ':0' }).status, 7);
});

test('with a display and no xvfb it refuses, and never opens on the desktop', () => {
  const done = plan(['gate'], { PATH: '/nowhere', DISPLAY: ':0' }, 'linux');
  assert.match(done.refused ?? '', /xvfb-run is not installed/);
});

test('with no display there is nothing to protect, and macOS guards the focus', () => {
  assert.equal(plan(['gate'], { PATH: process.env.PATH }, 'linux').refused, undefined);
  assert.equal(plan(['gate'], { PATH: process.env.PATH }, 'darwin').guard, true);
});

// KWB-407: bandwarp's app gates, run from two worktrees at once, opened windows over each other on the Mac's one screen and
// their gestures were refused ("another window covers the gate's window"); a rig flocks the one lock this names
test('a Mac run is told the machine\'s one screen lock, in the governor\'s folder, and the file is there to lock; Linux has none', () => {
  const governor = fresh('quiet-screen-');
  const env = { PATH: process.env.PATH ?? '', CLAUDE_PACKS_GOVERNOR_DIR: governor };
  assert.equal(plan(['gate'], env, 'darwin').env?.['QUIET_TEST_SCREEN_LOCK'], join(governor, 'screen.lock'));
  assert.equal(plan(['gate'], env, 'linux').env?.['QUIET_TEST_SCREEN_LOCK'], undefined, 'xvfb-run -a gives each run its own display');
  if (process.platform === 'darwin') {
    const r = run(['sh', '-c', 'test -f "$QUIET_TEST_SCREEN_LOCK" && echo "$QUIET_TEST_SCREEN_LOCK"'], env);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout.trim(), join(governor, 'screen.lock'));
  }
});

test('every run is told to be quiet, on any platform', () => {
  for (const platform of ['linux', 'darwin', 'win32']) {
    const { env } = plan(['gate'], { PATH: process.env.PATH }, platform);
    for (const [key, value] of Object.entries(QUIET_ENV)) assert.equal(env?.[key], value, `${platform} ${key}`);
  }
});

test('a run with no command says how to use it', () => {
  const done = run([], { PATH: process.env.PATH ?? '' });
  assert.equal(done.status, 2);
  assert.match(done.stderr, /usage/);
});

test('the law is always loaded, and the skill names the script', () => {
  assert.match(readFileSync(join(KIT, 'packs/base/rules/test-only-what-changed.md'), 'utf8'), /quiet-test\.mjs/);
  const skill = readFileSync(join(KIT, 'packs/base/skills/test-quietly/SKILL.md'), 'utf8');
  assert.match(skill, /^description: Use when/m);
  assert.ok(skill.length < 8000);
  assert.match(skill, /node \.claude\/tools\/quiet-test\.mjs/);
});

// KWB-583: the Mac focus guard, driven with stand-ins for lsappinfo and open on the run's PATH, so it runs anywhere
const FORMATS = {
  'macOS 27': { user: '"Users App" ASN:0x0-0x1: (in front) \\n    pid = 1 !cgsConnection\\n', mine: '    pid = %s !cgsConnection\\n' },
  'older macOS': { user: '"pid"=1\\n"LSDisplayName"="Users App"\\n', mine: '"pid"=%s\\n"LSDisplayName"="A Test Window"\\n' },
} as const;

/** Stand-in tools in a fresh folder: the run's own app is in front once the run has written its pid to `child`. */
function fakeMac(format: keyof typeof FORMATS): { dir: string; log: (name: string) => string[] } {
  const dir = fresh('mac-front-');
  const { user, mine } = FORMATS[format];
  const tool = (name: string, body: string): void => {
    writeFileSync(join(dir, name), `#!/bin/sh\n${body}\n`);
    chmodSync(join(dir, name), 0o755);
  };
  tool('lsappinfo', `echo "$*" >> "${dir}/asked"
case "$1" in
front) if [ -s "${dir}/child" ]; then echo ASN:mine; else echo ASN:user; fi ;;
info) case "$*" in *ASN:mine*) printf '${mine}' "$(cat "${dir}/child")" ;; *) printf '${user}' ;; esac ;;
esac`);
  tool('open', `echo "$*" >> "${dir}/opened"; rm -f "${dir}/child"`);
  const log = (name: string): string[] => existsSync(join(dir, name)) ? readFileSync(join(dir, name), 'utf8').trim().split('\n') : [];
  return { dir, log };
}

/** Runs `command` through the runner as a Mac, and gives back the CPU the runner itself used, in milliseconds. */
function asMac(command: readonly string[], path: string): { status: number | null; cpuMs: number; stderr: string } {
  const script = `const { main } = await import(${JSON.stringify(pathToFileURL(TOOL).href)});
const code = await main(${JSON.stringify(command)}, process.env, 'darwin');
const used = process.cpuUsage();
console.log('cpu', (used.user + used.system) / 1000);
process.exit(code);`;
  const env = { PATH: path, CLAUDE_PACKS_GOVERNOR_DIR: fresh('quiet-gov-') };
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8', env });
  return { status: r.status, cpuMs: Number(/cpu ([\d.]+)/.exec(r.stdout)?.[1]), stderr: r.stderr };
}

for (const format of ['macOS 27', 'older macOS'] as const) {
  test(`an app the run started is sent back to the user's app, as ${format} words it (KWB-583)`, () => {
    const mac = fakeMac(format);
    const r = asMac(['sh', '-c', `sleep 1; echo $$ > "${mac.dir}/child"; exec sleep 3`], `${mac.dir}:/usr/bin:/bin`);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(mac.log('opened'), ['-a Users App']);
  });
}

test('the guard asks little while nothing changes: at most one call a second (KWB-583)', () => {
  const mac = fakeMac('macOS 27');
  const r = asMac(['sleep', '4'], `${mac.dir}:/usr/bin:/bin`);
  assert.equal(r.status, 0, r.stderr);
  const asked = mac.log('asked');
  assert.ok(asked.length <= 7, `${asked.length} lsappinfo calls in 4 s`);
  assert.equal(asked.filter((line) => line.startsWith('info')).length, 1, 'the front app is named once, not every look');
});

test('a long PATH does not make each look expensive: the guard asks its tools by full path (KWB-583)', () => {
  const mac = fakeMac('macOS 27');
  const long = Array.from({ length: 800 }, (_, i) => `/nowhere/${i}`).join(':');
  const r = asMac(['sleep', '4'], `${long}:${mac.dir}:/usr/bin:/bin`);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.cpuMs < 1500, `the runner used ${r.cpuMs} ms of CPU over a 4 s run`);
});
