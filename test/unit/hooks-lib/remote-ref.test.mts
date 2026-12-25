// remote-ref.mts: a remote-tracking ref read as the remote's own head (KWB-514). A push by URL moves no local ref.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { renameSync } from 'node:fs';
import { test } from 'node:test';
import { join } from 'node:path';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { freshRemoteRef } from '../../../packs/base/hooks/lib/remote-ref.mts';
import { authExtra } from '../../../packs/base/hooks/lib/remote-heads.mts';

const git = (cwd: string, ...args: string[]): string => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

/** A repo and its bare "GitHub"; origin/main is one commit behind the hub after a push by URL. */
function rig(): { dir: string; hub: string; head: string } {
  const top = scratchDir('remote-ref-');
  const dir = join(top, 'repo');
  const hub = join(top, 'hub.git');
  git(top, 'init', '-q', '--bare', '-b', 'main', hub);
  git(top, 'init', '-q', '-b', 'main', dir);
  git(dir, 'remote', 'add', 'origin', hub);
  for (const f of ['one', 'two']) {
    put(join(dir, `${f}.txt`), f);
    git(dir, 'add', `${f}.txt`);
    git(dir, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', f);
    git(dir, 'push', '-q', f === 'one' ? 'origin' : hub, 'main');   // the second by URL: origin/main stays at one
  }
  return { dir, hub, head: git(dir, 'rev-parse', 'HEAD') };
}

test('a stale origin/<branch> is fetched level with the remote\'s head; level, nothing moves', () => {
  const { dir, head } = rig();
  assert.notEqual(git(dir, 'rev-parse', 'origin/main'), head);
  const first = freshRemoteRef(dir, process.env, 'origin/main');
  assert.deepEqual(first, { ref: 'origin/main', sha: head, moved: true });
  assert.equal(git(dir, 'rev-parse', 'origin/main'), head);
  assert.deepEqual(freshRemoteRef(dir, process.env, 'origin/main'), { ref: 'origin/main', sha: head, moved: false });
});

test('a ref that is no remote branch is not judged; a missing branch and a remote that is away are errors, never a guess', () => {
  const { dir, hub } = rig();
  assert.equal(freshRemoteRef(dir, process.env, 'HEAD'), null);
  assert.equal(freshRemoteRef(dir, process.env, 'work/x'), null);   // "work" is no remote
  assert.match(String((freshRemoteRef(dir, process.env, 'origin/nope') as { error: string }).error), /no branch nope/);
  renameSync(hub, `${hub}.away`);
  assert.equal('error' in (freshRemoteRef(dir, process.env, 'origin/main') ?? {}), true);
});

test('the token goes as a header through the environment, only to GitHub, only when one is named', () => {
  assert.deepEqual(authExtra('/some/path.git', 'T', { T: 'abc' }), {});
  assert.deepEqual(authExtra('https://github.com/a/b.git', 'T', { T: '', HOME: '/nowhere' }), {});
  const extra = authExtra('https://github.com/a/b.git', 'T', { T: 'abc' });
  assert.equal(extra['GIT_CONFIG_KEY_0'], 'http.extraHeader');
  assert.match(String(extra['GIT_CONFIG_VALUE_0']), /^Authorization: Basic /);
});
