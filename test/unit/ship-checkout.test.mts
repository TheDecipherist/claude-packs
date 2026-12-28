// KWB-544 (vsynthgt KF-1807): the ship moved the local main ref and left the main checkout, which projects link to, on an old branch.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { join } from 'node:path';
import { put } from '../../packs/base/hooks/lib/files.mts';
import { leaveMainCheckout } from '../../scripts/ship-checkout.mts';
import { commitVersion, gitIn, kitRepo } from '../kit-repo-rig.mts';

/** The ship's state after landing: main's ref holds the release, the main checkout sits on an old merged branch. */
function shipped(): { kit: string; sha: string } {
  const kit = kitRepo('2.1.3');
  gitIn(kit, 'switch', '-q', '-c', 'work/old');
  gitIn(kit, 'switch', '-q', '-c', 'work/release', 'main');
  const sha = commitVersion(kit, '2.1.17');
  gitIn(kit, 'update-ref', 'refs/heads/main', sha);
  gitIn(kit, 'switch', '-q', 'work/old');
  return { kit, sha };
}
const run = (kit: string, sha: string, built: string[] = [], builds = true): { ok: boolean; said: string } => {
  const said: string[] = [];
  const build = (dir: string): boolean => { built.push(`${dir} ${gitIn(dir, 'rev-parse', 'HEAD')}`); return builds; };
  const ok = leaveMainCheckout(kit, sha, process.env, (l) => said.push(l), (l) => said.push(l), build);
  return { ok, said: said.join('\n') };
};

test('a main checkout on a merged branch is switched to main at the release', () => {
  const { kit, sha } = shipped();
  const out = run(kit, sha);
  assert.equal(out.ok, true, out.said);
  assert.equal(gitIn(kit, 'rev-parse', '--abbrev-ref', 'HEAD'), 'main');
  assert.equal(gitIn(kit, 'rev-parse', 'HEAD'), sha);
});

test('uncommitted changes there are never touched, and the ship says it could not', () => {
  const { kit, sha } = shipped();
  put(join(kit, 'package.json'), '{"mine":1}');
  const out = run(kit, sha);
  assert.equal(out.ok, false);
  assert.match(out.said, /could not be left on main.*uncommitted/s);
  assert.equal(gitIn(kit, 'rev-parse', '--abbrev-ref', 'HEAD'), 'work/old');
});

test('a branch there with commits main lacks is somebody\'s work: left, and said', () => {
  const { kit, sha } = shipped();
  commitVersion(kit, '2.1.4');
  const out = run(kit, sha);
  assert.equal(out.ok, false);
  assert.match(out.said, /work\/old.*commits main does not hold/s);
  assert.equal(gitIn(kit, 'rev-parse', '--abbrev-ref', 'HEAD'), 'work/old');
});

// KWB-566: the checkout ran an older build's .mjs after every ship: it moved to the release and was never built.
test('the main checkout is built at the release, whether it was moved there or already stood there', () => {
  const { kit, sha } = shipped();
  const built: string[] = [];
  assert.equal(run(kit, sha, built).ok, true);
  assert.equal(run(kit, sha, built).ok, true);
  assert.deepEqual(built, [`${kit} ${sha}`, `${kit} ${sha}`]);
});

test('a build that fails there is said, never passed over', () => {
  const { kit, sha } = shipped();
  const out = run(kit, sha, [], false);
  assert.equal(out.ok, false);
  assert.match(out.said, /npm run build.*failed/s);
});
