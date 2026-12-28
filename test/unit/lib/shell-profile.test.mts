// lib/shell-profile.mts (KWB-487): Go's folders go on PATH through one marked block in each shell profile, and the proof starts a
// NEW bash, login and interactive, from a bare system PATH: a profile without the block, or a block naming the wrong folder, is
// red; the right block is green. HOME is a scratch folder, so no real profile is read or written.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { END, pathBlock, proveOnPath, START, withBlock, writePathBlock } from '../../../lib/shell-profile.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { plantGo } from '../../fake-go.mts';

const count = (text: string, part: string): number => text.split(part).length - 1;

test('the block is written once, replaced on the next run, and the rest of a profile is kept', () => {
  const once = withBlock('alias ll="ls -l"\n', pathBlock(['/a/bin'], '/home/u'));
  const twice = withBlock(once, pathBlock(['/home/u/.local/go/bin'], '/home/u'));
  assert.equal(count(twice, START), 1);
  assert.equal(count(twice, END), 1);
  assert.match(twice, /^alias ll="ls -l"\n/);
  assert.match(twice, /export PATH="\$HOME\/\.local\/go\/bin:\$PATH"/);
  assert.doesNotMatch(twice, /\/a\/bin/);
});

test('the language servers\' folders go after the PATH a shell has, Go\'s before it', () => {
  assert.match(pathBlock(['/home/u/.local/go/bin'], '/home/u', ['/opt/npm/bin']), /export PATH="\$HOME\/\.local\/go\/bin:\$PATH:\/opt\/npm\/bin"/);
});

test('green: a server only a login profile adds is found by a new interactive bash once the block names its folder', () => {
  const env = home((h) => { plantGo(join(h, 'npm/bin/tsls'), 'x'); put(join(h, '.bash_profile'), `export PATH="${join(h, 'npm/bin')}:$PATH"\n`); });
  writePathBlock([join(env.HOME, '.local/go/bin')], env, ['bash']);
  assert.ok(proveOnPath(['tsls'], env, null, ['bash']).some((p) => p.includes('bash -ic shell does not find tsls')));
  writePathBlock([join(env.HOME, '.local/go/bin')], env, ['bash'], [join(env.HOME, 'npm/bin')]);
  assert.deepEqual(proveOnPath(['tsls'], env, null, ['bash']), []);
});

test('a narrower block is rewritten: a folder any profile\'s block names is kept while it exists, the same in every profile (KWB-538)', () => {
  const h = scratchDir('profile-wide-');
  const env = { HOME: h, SHELL: '/bin/bash' };
  const [servers, npm, gone] = [join(h, 'brew/bin'), join(h, 'npm/bin'), join(h, 'gone/bin')];
  for (const d of [servers, npm]) put(join(d, 'x'), '');
  put(join(h, '.bash_profile'), pathBlock([join(h, '.local/go/bin')], h, [servers, gone]));
  put(join(h, '.bashrc'), `# mine\n${pathBlock([join(h, '.local/go/bin')], h)}`);   // the narrower block
  writePathBlock([join(h, '.local/go/bin')], env, ['bash'], [npm]);
  const wide = pathBlock([join(h, '.local/go/bin')], h, [servers, npm]);
  assert.equal(readFileSync(join(h, '.bash_profile'), 'utf8'), wide);
  assert.equal(readFileSync(join(h, '.bashrc'), 'utf8'), `# mine\n\n${wide}`);
  writePathBlock([join(h, '.local/go/bin')], env, ['bash']);   // a project with no language server
  assert.equal(readFileSync(join(h, '.bash_profile'), 'utf8'), wide);
});

test('every profile that exists, and bash\'s login and interactive files, get the block', () => {
  const home = scratchDir('profile-home-');
  put(join(home, '.zshrc'), '# mine\n');
  put(join(home, '.bash_profile'), '# mine\n');
  // .bash_profile is bash's login file when it exists (bash then never reads .profile); .bashrc is made for an interactive bash
  assert.deepEqual(writePathBlock(['/x/bin'], { HOME: home, SHELL: '/bin/bash' }, ['bash']), ['.bash_profile', '.bashrc', '.zshrc'].map((p) => join(home, p)));
  assert.equal(existsSync(join(home, '.profile')), false);
  const empty = scratchDir('profile-empty-');
  assert.deepEqual(writePathBlock(['/x/bin'], { HOME: empty, SHELL: '/bin/bash' }, ['bash']), [join(empty, '.profile'), join(empty, '.bashrc')]);
  assert.equal(existsSync(join(empty, '.zshrc')), false);
});

test('red then green: with only .bash_profile, a new interactive bash finds go once .bashrc has the block too', () => {
  const env = home((h) => { put(join(h, '.bash_profile'), `${pathBlock([join(h, '.local/go/bin')], h)}`); });
  assert.ok(proveOnPath(['go'], env, 'go1.99.1', ['bash']).some((p) => p.includes('bash -ic shell')));
  writePathBlock([join(env.HOME, '.local/go/bin')], env, ['bash']);
  assert.deepEqual(proveOnPath(['go'], env, 'go1.99.1', ['bash']), []);
});

/** A home whose kit Go is go1.99.1 in ~/.local/go/bin, with the profiles as `profiles` says. */
function home(profiles: (h: string) => void): { HOME: string; SHELL: string } {
  const h = scratchDir('prove-home-');
  plantGo(join(h, '.local/go/bin/go'), 'go1.99.1');
  profiles(h);
  return { HOME: h, SHELL: '/bin/bash' };
}

test('red: a new bash does not find the installed go when no profile has the block', () => {
  const env = home((h) => { writeFileSync(join(h, '.profile'), '# nothing\n'); writeFileSync(join(h, '.bashrc'), '# nothing\n'); });
  const problems = proveOnPath(['go'], env, 'go1.99.1', ['bash']);
  // a login shell may find the machine's own go through the system's PATH (macOS's path_helper adds /opt/homebrew/bin): never this one
  for (const form of ['-lc', '-ic']) assert.ok(problems.some((p) => p.includes(`bash ${form} shell`)), problems.join('\n'));
});

test('red: a block naming the wrong folder', () => {
  const env = home((h) => writePathBlock([join(h, 'elsewhere/bin')], { HOME: h, SHELL: '/bin/bash' }));
  assert.notDeepEqual(proveOnPath(['go'], env, 'go1.99.1', ['bash']), []);
});

test('red: the go first on PATH is not the version installed', () => {
  const env = home((h) => { plantGo(join(h, 'old/bin/go'), 'go1.20.0'); writePathBlock([join(h, 'old/bin')], { HOME: h, SHELL: '/bin/bash' }); });
  assert.ok(proveOnPath(['go'], env, 'go1.99.1', ['bash']).some((p) => /finds go1\.20\.0 first on PATH/.test(p)));
});

test('green: with the block, a new login and a new interactive bash find go, the version installed, by PATH alone', () => {
  const env = home((h) => writePathBlock([join(h, '.local/go/bin'), join(h, 'go/bin')], { HOME: h, SHELL: '/bin/bash' }));
  assert.deepEqual(proveOnPath(['go'], env, 'go1.99.1', ['bash']), []);
  assert.match(readFileSync(join(env.HOME, '.profile'), 'utf8'), /\$HOME\/\.local\/go\/bin/);
});
