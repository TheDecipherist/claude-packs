// wsl-home: under WSL a project on a Windows drive is told to move to the WSL home; everywhere else the hook is silent (KWB-435).
import { test } from 'node:test';
import { assert } from '../../kit-cli.mts';
import { isWsl, windowsDrive, wslNotice } from '../../../packs/base/hooks/lib/wsl.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';

const WSL_KERNEL = (): string => 'Linux version 6.6.87.2-microsoft-standard-WSL2';
const LINUX_KERNEL = (): string => 'Linux version 6.8.0-generic';

test('WSL is told by its shells\' variables or by the kernel, and plain Linux and macOS are not WSL', () => {
  assert.equal(isWsl({ WSL_DISTRO_NAME: 'Ubuntu' }, LINUX_KERNEL), true);
  assert.equal(isWsl({}, WSL_KERNEL), true);
  assert.equal(isWsl({}, LINUX_KERNEL), false);
  assert.equal(isWsl({}, () => ''), false, 'macOS has no /proc/version');
});

test('a Windows drive is /mnt/<letter>, and nothing else', () => {
  assert.deepEqual(['/mnt/c/x', '/mnt/D', '/mnt/data/x', '/home/me/mnt/c/x', '/Users/me'].map(windowsDrive), ['c', 'd', null, null, null]);
});

test('the notice comes only for both together, and a name with a space is quoted', () => {
  assert.equal(wslNotice('/mnt/c/x', {}, LINUX_KERNEL), '', 'a disk mounted at /mnt/c on plain Linux');
  assert.equal(wslNotice('/home/me/x', {}, WSL_KERNEL), '');
  assert.match(wslNotice('/mnt/c/My App', {}, WSL_KERNEL), /cp -r "\/mnt\/c\/My App" ~\/projects\/ && cd ~\/projects\/"My App"/);
});

holdsTheContract({
  hook: 'wsl-home.mjs',
  dir: () => fixture('base'),
  same: () => ({ payload: { hook_event_name: 'SessionStart', cwd: '/mnt/c/Users/me/app' }, env: { WSL_DISTRO_NAME: 'Ubuntu' }, status: 0 }),
});
