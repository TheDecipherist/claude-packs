// lib/ccache-setup.mts (KWB-581): `machine install` sets the shared compiler cache up: base_dir at the folder that holds the
// projects, hash_dir false, max_size raised where the disk has room. A real ccache against a config and a cache of its own in a
// scratch folder; the user's are never read or written.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, realpathSync } from 'node:fs';
import { delimiter, dirname, join } from 'node:path';
import { test } from 'node:test';
import { ccacheSetup } from '../../../lib/ccache-setup.mts';
import { machineInstall } from '../../../lib/machine-cli.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { onPath } from '../../../packs/base/hooks/lib/lsp.mts';
import { fakeRelease } from '../../fake-go.mts';

const GB = 1e9;
const BIN = onPath('ccache', process.env);
const skip = BIN === null ? 'no ccache on this machine' : false;

function rig(config = '') {
  const projects = join(realpathSync(scratchDir('ccs-')), 'projects');
  const dir = join(projects, 'one');
  mkdirSync(dir, { recursive: true });
  const home = scratchDir('ccs-home-');
  const file = join(home, 'ccache.conf');
  put(file, config);
  const env = { HOME: home, PATH: [BIN ?? '', '/usr/bin', '/bin'].join(delimiter), CCACHE_CONFIGPATH: file, CCACHE_DIR: join(home, 'cache') };
  const said: string[] = [];
  const conf = (): string => readFileSync(file, 'utf8');
  const get = (key: string): string => execFileSync('ccache', ['--get-config', key], { env, encoding: 'utf8' }).trim();
  const setup = (free = 800) => ccacheSetup(dir, { env, log: (l) => said.push(l), free: () => free * GB });
  return { projects, dir, home, env, said, conf, get, setup };
}

test('an unset cache is set up, each change said with what it was; a second run changes nothing', { skip }, () => {
  const m = rig();
  m.setup();
  assert.equal(m.get('base_dir'), m.projects);
  assert.equal(m.get('hash_dir'), 'false');
  assert.match(m.get('max_size'), /^100\.0 G/);
  const text = m.said.join('\n');
  assert.match(text, /base_dir/);
  assert.match(text, /hash_dir true -> false/);
  assert.match(text, /max_size 5\.0 .*-> 100G/);
  const before = m.conf();
  m.said.length = 0;
  m.setup();
  assert.equal(m.conf(), before);
  assert.deepEqual(m.said, []);
});

test('a base_dir naming one project is widened; one above the projects, a larger size and a short disk are left alone', { skip }, () => {
  const one = rig();
  put(one.env.CCACHE_CONFIGPATH, `base_dir = ${one.dir}\n`);
  one.setup();
  assert.equal(one.get('base_dir'), one.projects);

  const wide = rig();
  put(wide.env.CCACHE_CONFIGPATH, `base_dir = ${dirname(wide.projects)}\nhash_dir = false\nmax_size = 200G\n`);
  const before = wide.conf();
  wide.setup();
  assert.equal(wide.conf(), before);

  const short = rig('max_size = 10G\nhash_dir = false\n');
  short.setup(30);
  assert.match(short.get('max_size'), /^10\.0 G/);
});

test('a base_dir elsewhere is left as it is, and said', { skip }, () => {
  const m = rig();
  const elsewhere = realpathSync(scratchDir('ccs-else-'));
  put(m.env.CCACHE_CONFIGPATH, `base_dir = ${elsewhere}\nhash_dir = false\nmax_size = 200G\n`);
  m.setup();
  assert.equal(m.get('base_dir'), elsewhere);
  assert.match(m.said.join('\n'), /left as it is/);
});

test('machine install sets the cache up', { skip }, async () => {
  const m = rig();
  const said: string[] = [];
  await machineInstall(m.dir, { env: { ...m.env, CLAUDE_CONFIG_DIR: join(m.home, '.claude'), SHELL: '/bin/bash', GOBIN: '', GOPATH: '', GOROOT: '' },
    log: (l) => said.push(l), run: () => true, fetcher: fakeRelease('go1.99.1').fetcher, shells: ['bash'] });
  assert.equal(m.get('base_dir'), m.projects);
  assert.match(said.join('\n'), /ccache: /);
});
