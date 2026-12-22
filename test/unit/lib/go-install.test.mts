// lib/go-install.mts (KWB-487): go.dev's newest stable archive for this machine is picked, checked by its SHA-256 and unpacked
// into ~/.local/go; a Go already at that version is kept and nothing is downloaded. go.dev is a planted list and archive.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { goVersionOf, installGo, pickRelease, RELEASES } from '../../../lib/go-install.mts';
import { scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { fakeRelease, plantGo } from '../../fake-go.mts';

const quiet = (): void => undefined;
const machineWith = (path = '/usr/bin:/bin') => ({ HOME: scratchDir('go-home-'), PATH: path, GOROOT: '' });

test('the first stable release with an archive for this machine is picked; a release candidate is not', () => {
  const { fetcher } = fakeRelease('go1.99.1');
  return fetcher.json(RELEASES).then((list) => {
    const picked = pickRelease(list);
    assert.equal(picked.version, 'go1.99.1');
    assert.match(picked.filename, new RegExp(`${process.platform}`));
    assert.throws(() => pickRelease(list, 'plan9', 'mips'), /no stable Go archive for plan9-mips/);
  });
});

test('no Go: the archive is downloaded, checked and unpacked into ~/.local/go, and its go runs', async () => {
  const env = machineWith();
  const release = fakeRelease('go1.99.1');
  const got = await installGo({ env, log: quiet, fetcher: release.fetcher });
  assert.equal(got.kind, 'installed');
  assert.equal(got.goroot, join(env.HOME, '.local/go'));
  assert.equal(goVersionOf(join(env.HOME, '.local/go/bin/go'), env), 'go1.99.1');
  assert.ok(release.asked.some((u) => u.endsWith(release.filename)), 'the archive was downloaded');
});

test('a wrong SHA-256 installs nothing', async () => {
  const env = machineWith();
  await assert.rejects(installGo({ env, log: quiet, fetcher: fakeRelease('go1.99.1', { wrongSum: true }).fetcher }), /SHA-256 .* nothing installed/);
  assert.equal(existsSync(join(env.HOME, '.local/go')), false);
});

test('Go at the latest version on PATH is kept and nothing is downloaded', async () => {
  const bin = scratchDir('go-path-');
  plantGo(join(bin, 'go'), 'go1.99.1');
  const env = machineWith(`${bin}:/usr/bin:/bin`);
  const release = fakeRelease('go1.99.1');
  const got = await installGo({ env, log: quiet, fetcher: release.fetcher });
  assert.equal(got.kind, 'had');
  assert.deepEqual(release.asked, [RELEASES]);
  assert.equal(existsSync(join(env.HOME, '.local/go')), false);
});

test('the kit\'s ~/.local/go at the latest is kept when an older go comes first on this session\'s PATH: nothing is downloaded', async () => {
  const bin = scratchDir('go-first-');
  plantGo(join(bin, 'go'), 'go1.98.0');
  const env = machineWith(`${bin}:/usr/bin:/bin`);
  plantGo(join(env.HOME, '.local/go/bin/go'), 'go1.99.1');
  const release = fakeRelease('go1.99.1');
  const got = await installGo({ env, log: quiet, fetcher: release.fetcher });
  assert.equal(got.kind, 'had');
  assert.equal(got.goroot, join(env.HOME, '.local/go'));
  assert.deepEqual(release.asked, [RELEASES]);
});

test('an older Go elsewhere stays; the kit\'s older ~/.local/go is replaced by the new one', async () => {
  const bin = scratchDir('go-old-');
  plantGo(join(bin, 'go'), 'go1.98.0');
  const env = machineWith(`${bin}:/usr/bin:/bin`);
  plantGo(join(env.HOME, '.local/go/bin/go'), 'go1.97.0');
  const got = await installGo({ env, log: quiet, fetcher: fakeRelease('go1.99.1').fetcher });
  assert.equal(got.kind, 'installed');
  assert.equal(goVersionOf(join(env.HOME, '.local/go/bin/go'), env), 'go1.99.1');
  assert.equal(goVersionOf(join(bin, 'go'), env), 'go1.98.0', 'the other Go is left as it was');
});
