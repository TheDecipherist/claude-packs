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
const run = (kit: string, sha: string): { ok: boolean; said: string } => {
  const said: string[] = [];
  const ok = leaveMainCheckout(kit, sha, process.env, (l) => said.push(l), (l) => said.push(l));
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
