// A macOS build is signed with one stable local identity (KWB-602): signed ad-hoc, every build is a new signature and macOS
// forgets each permission it was given. The script that makes the identity and the CMake step that signs with it run here against
// stand-ins for `security` and `codesign`, so no keychain is touched.
import { chmodSync, mkdirSync, readFileSync } from 'node:fs';
import { assert, fresh, join, spawnSync, test, writeFileSync } from '../../kit-cli.mts';
import { fixture } from '../../fixtures/installs.mts';

const project = fixture('synth-creator');
const MAKE = join(project, '.claude/tools/make-dev-signing.sh');
const SIGN = join(project, '.claude/tools/sign-dev.cmake');
const mac = { skip: process.platform !== 'darwin' && 'codesign and the keychain are macOS' };

// A PATH whose `security` holds an identity once one is trusted, and whose `codesign` writes down how it was called.
function standIns(): { dir: string; env: NodeJS.ProcessEnv; calls: () => string } {
  const dir = fresh('signing-');
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  const tool = (name: string, body: string): void => { writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`); chmodSync(join(bin, name), 0o755); };
  tool('security', `echo "security $1" >> "${dir}/calls"
if [ "$1" = add-trusted-cert ]; then : > "${dir}/trusted"; fi
if [ "$1" = find-identity ] && [ -f "${dir}/trusted" ]; then echo '  1) ABC "Local Dev Signing"'; fi`);
  tool('codesign', `echo "codesign $*" >> "${dir}/calls"`);
  const env = { ...process.env, HOME: dir, PATH: `${bin}:${process.env['PATH'] ?? ''}` };
  return { dir, env, calls: () => { try { return readFileSync(join(dir, 'calls'), 'utf8'); } catch { return ''; } } };
}

test('the script makes the identity once, and a second run says it is made (KWB-602)', mac, () => {
  const s = standIns();
  const first = spawnSync('bash', [MAKE], { env: s.env, encoding: 'utf8' });
  assert.equal(first.status, 0, first.stdout + first.stderr);
  assert.match(s.calls(), /security import\n[\s\S]*security add-trusted-cert/);
  // without the partition list every codesign asks for the login password again, one dialog per build (KWB-614)
  assert.match(s.calls(), /security add-trusted-cert\n[\s\S]*security set-key-partition-list/);
  const again = spawnSync('bash', [MAKE], { env: s.env, encoding: 'utf8' });
  assert.equal(again.status, 0, again.stderr);
  assert.match(again.stdout, /already made: Local Dev Signing/);
  assert.equal(s.calls().match(/security import/g)?.length, 1);
});

test('the CMake step signs a bundle with the identity, and leaves it alone on a machine with none (KWB-602)', mac, () => {
  const s = standIns();
  const bundle = join(s.dir, 'A.app');
  mkdirSync(bundle);
  const sign = () => spawnSync('cmake', [`-DBUNDLE=${bundle}`, '-P', SIGN], { env: s.env, encoding: 'utf8' });
  assert.equal(sign().status, 0);
  assert.doesNotMatch(s.calls(), /codesign/);
  writeFileSync(join(s.dir, 'trusted'), '');
  const r = sign();
  assert.equal(r.status, 0, r.stderr);
  assert.match(s.calls(), /codesign --force --deep --sign Local Dev Signing .*A\.app/);
});

test('a new project\'s CLAUDE.md says builds are signed with a stable identity, and the rule is installed (KWB-602)', () => {
  assert.match(readFileSync(join(project, 'CLAUDE.md'), 'utf8'), /with one stable local identity, never ad-hoc/);
  assert.match(readFileSync(join(project, '.claude/rules/builds-are-signed-stably.md'), 'utf8'), /make-dev-signing\.sh/);
  assert.doesNotMatch(readFileSync(join(fixture('base'), 'CLAUDE.md'), 'utf8'), /stable local identity/);
});
