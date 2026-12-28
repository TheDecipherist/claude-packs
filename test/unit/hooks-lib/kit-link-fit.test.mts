// KWB-544 (vsynthgt KF-1807): a linked kit checkout left on an old merged branch installed 2.1.3 over a newer kit, and nothing said so.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { folderGit, unfitKit } from '../../../packs/base/hooks/lib/kit-link-fit.mts';
import { commitVersion, gitIn, kitRepo } from '../../kit-repo-rig.mts';

test('main, with no newer published version, is fit to update from; so is a detached head at main', () => {
  const kit = kitRepo('2.1.17');
  assert.equal(unfitKit(kit, folderGit(process.env)), null);
  gitIn(kit, 'switch', '-q', '--detach');
  assert.equal(unfitKit(kit, folderGit(process.env)), null);
});

test('a checkout on a branch behind main is unfit, named with the branch and the fix', () => {
  const kit = kitRepo('2.1.3');
  gitIn(kit, 'switch', '-q', '-c', 'work/2.1.4-old');
  gitIn(kit, 'switch', '-q', 'main');
  commitVersion(kit, '2.1.17');
  gitIn(kit, 'switch', '-q', 'work/2.1.4-old');
  const why = unfitKit(kit, folderGit(process.env)) ?? '';
  assert.match(why, /is on work\/2\.1\.4-old, not the kit's main/);
  assert.match(why, /git switch main.*npm run build/);
});

test('a main older than the newest published version is unfit', () => {
  const kit = kitRepo('2.1.3');
  gitIn(kit, 'tag', 'v2.1.17');
  assert.match(unfitKit(kit, folderGit(process.env)) ?? '', /holds 2\.1\.3, older than the published 2\.1\.17/);
});

test('a folder that is no git checkout with a main is not judged', () => {
  assert.equal(unfitKit('/', () => null), null);
});
