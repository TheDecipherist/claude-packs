// lib/machine-cli.mts (KWB-487): `machine` says what this machine lacks for the project; `machine install` gets Go and the language
// servers and proves them (a new bash finds them by PATH, Go builds a module); an install with CLAUDE_PACKS_MACHINE=off adds the
// plugins alone. go.dev, every install command and the home folder are planted, so nothing is installed on this machine.
import assert from 'node:assert/strict';
import { chmodSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import type { RunCommand } from '../../../lib/lsp-cli.mts';
import { machineAtInstall, machineInstall, machineReport } from '../../../lib/machine-cli.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { fakeRelease } from '../../fake-go.mts';

interface Rig { dir: string; home: string; env: Record<string, string>; ran: string[]; said: string[]; run: RunCommand; log: (l: string) => void }

/** A Go project of five files on a machine with no Go, no plugin and no program; its commands install what they name. */
function rig(): Rig {
  const dir = scratchDir('machine-project-');
  for (const n of [1, 2, 3, 4, 5]) put(join(dir, `src/m${n}.go`), 'package m\n');
  const home = scratchDir('machine-home-');
  const env = { HOME: home, CLAUDE_CONFIG_DIR: join(home, '.claude'), PATH: '/usr/bin:/bin', SHELL: '/bin/bash', GOBIN: '', GOPATH: '', GOROOT: '', CLAUDE_PACKS_MACHINE: '' };
  const ran: string[] = [];
  const said: string[] = [];
  const run: RunCommand = (words) => {
    const line = typeof words === 'string' ? words : words.join(' ');
    ran.push(line);
    const plugin = /plugin install (\S+)/.exec(line)?.[1];
    if (plugin !== undefined) put(join(home, '.claude/plugins/installed_plugins.json'), JSON.stringify({ plugins: { [plugin]: [{ scope: 'user' }] } }));
    if (line.startsWith('go install')) { put(join(home, 'go/bin/gopls'), '#!/bin/sh\n'); chmodSync(join(home, 'go/bin/gopls'), 0o755); }
    return true;
  };
  return { dir, home, env, ran, said, run, log: (l) => said.push(l) };
}

test('machine: Go and the server are named, with the install command, and it exits 1', () => {
  const m = rig();
  assert.equal(machineReport(m.dir, { env: m.env, log: m.log }), 1);
  const text = m.said.join('\n');
  assert.match(text, /Go: the go toolchain/);
  assert.match(text, /gopls/);
  assert.match(text, /machine install/);
});

test('machine install: Go from go.dev, the server, PATH in the profiles, and every proof holds', async () => {
  const m = rig();
  const release = fakeRelease('go1.99.1');
  const code = await machineInstall(m.dir, { env: m.env, log: m.log, run: m.run, fetcher: release.fetcher, shells: ['bash'] });
  assert.equal(code, 0, m.said.join('\n'));
  assert.ok(m.ran.some((l) => l.startsWith('go install golang.org/x/tools/gopls')), 'gopls was installed with go');
  assert.match(readFileSync(join(m.home, '.bashrc'), 'utf8'), /\$HOME\/\.local\/go\/bin/);
  assert.match(m.said.join('\n'), /machine: ready \(Go go1\.99\.1/);
  assert.equal(machineReport(m.dir, { env: { ...m.env, PATH: `${join(m.home, '.local/go/bin')}:/usr/bin:/bin` }, log: m.log }), 0);
});

test('machine install fails, and says why, when Go cannot build a module', async () => {
  const m = rig();
  const code = await machineInstall(m.dir, { env: m.env, log: m.log, run: m.run, fetcher: fakeRelease('go1.99.1', { builds: false }).fetcher, shells: ['bash'] });
  assert.equal(code, 1);
  assert.match(m.said.join('\n'), /FAILED: go build of a one-file module failed/);
});

test('an install with CLAUDE_PACKS_MACHINE=off adds the plugins alone and never asks go.dev', async () => {
  const m = rig();
  const release = fakeRelease('go1.99.1');
  const code = await machineAtInstall(m.dir, { env: { ...m.env, CLAUDE_PACKS_MACHINE: 'off', CLAUDE_PACKS_LSP: '' }, log: m.log, run: m.run, fetcher: release.fetcher });
  assert.equal(code, 0);
  assert.deepEqual(release.asked, []);
  assert.ok(m.ran.some((l) => /plugin install gopls-lsp/.test(l)));
  assert.ok(!m.ran.some((l) => l.startsWith('go install')));
});

test('an install whose download fails says so and exits 1', async () => {
  const m = rig();
  const code = await machineAtInstall(m.dir, { env: m.env, log: m.log, run: m.run, fetcher: fakeRelease('go1.99.1', { wrongSum: true }).fetcher });
  assert.equal(code, 1);
  assert.match(m.said.join('\n'), /FAILED: the machine install: .*SHA-256/);
});
