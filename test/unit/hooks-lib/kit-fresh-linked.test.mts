// KWB-398: a project linked to a kit checkout by file: is behind when the checkout's commit is not the one its lock took, though
// both say the same version. vsynthgt ran a look-gate from before the census while the kit and its lock both read 2.0.0-dev.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { join } from 'node:path';
import { linkedKit, linkedVerdict } from '../../../packs/base/hooks/lib/kit-fresh-linked.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { toJson } from '../../../packs/base/hooks/lib/json.mts';

const HEAD = 'a'.repeat(40);
const OLD = 'b'.repeat(40);

function linked(lockCommit: string | null): string {
  const top = scratchDir('kit-linked-');
  put(join(top, 'claude-packs', 'package.json'), toJson({ name: '@thedecipherist/claude-packs', version: '2.0.0-dev' }));
  const root = join(top, 'synth');
  put(join(root, 'package.json'), toJson({ devDependencies: { '@thedecipherist/claude-packs': 'file:../claude-packs' } }));
  put(join(root, '.claude', 'claude-packs.lock.json'), toJson({ kit: '2.0.0-dev', packs: [], files: {}, ...(lockCommit ? { kitCommit: lockCommit } : {}) }));
  return root;
}
const git = (head: string | null) => (_dir: string, ...args: string[]): string | null => (args[0] === 'rev-parse' ? head : null);

test('KWB-398: a linked checkout that moved since the update is said, and stops a run with nobody there', () => {
  const root = linked(OLD);
  assert.ok(linkedKit(root)?.endsWith('claude-packs'));
  const said = linkedVerdict(root, { git: git(HEAD), unattended: false });
  assert.match(said?.say ?? '', /hooks are from bbbbbbbb.*older than the kit's/);
  assert.equal(said?.block, false);
  assert.equal(linkedVerdict(root, { git: git(HEAD), unattended: true })?.block, true);
  assert.match(linkedVerdict(linked(null), { git: git(HEAD), unattended: false })?.say ?? '', /an update that kept no commit/);
});

test('KWB-398: the update\'s own commit, a checkout that is no git repo, and an npm install say nothing', () => {
  assert.equal(linkedVerdict(linked(HEAD), { git: git(HEAD), unattended: true }), null);
  assert.equal(linkedVerdict(linked(OLD), { git: git(null), unattended: true }), null);
  const npm = scratchDir('kit-npm-');
  put(join(npm, 'package.json'), toJson({ devDependencies: { '@thedecipherist/claude-packs': '^2.0.0' } }));
  assert.equal(linkedKit(npm), null);
  assert.equal(linkedVerdict(npm, { git: git(HEAD), unattended: true }), null);
});
