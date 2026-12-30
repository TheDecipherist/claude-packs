// lib/kit-link.mts: update and init from a kit checkout link the project's dependency to that checkout (KWB-383, bandwarp WB-1095).
import assert from 'node:assert/strict';
import { lstatSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { linkKit, linkedRefusal, projectRoot } from '../../../lib/kit-link.mts';
import { commitVersion, gitIn, kitRepo } from '../../kit-repo-rig.mts';
import { put, readText, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { parseJson } from '../../../packs/base/hooks/lib/json.mts';

const KIT = '@thedecipherist/claude-packs';
const pins = (project: string): string | undefined => parseJson<{ devDependencies?: Record<string, string> }>(readText(join(project, 'package.json')))?.devDependencies?.[KIT];

/** A kit checkout beside a project that pins the published kit and holds 1.9.0 in node_modules, as bandwarp did. */
function rig(): { base: string; kit: string; project: string } {
  const base = scratchDir('kit-link-');
  const kit = join(base, 'claude-packs');
  put(join(kit, 'package.json'), JSON.stringify({ name: KIT, version: '2.0.0-dev' }));
  put(join(kit, 'lib/cli.mts'), '// source\n');
  put(join(kit, 'bin/claude-packs.mjs'), '// the kit\n');
  const project = join(base, 'bandwarp');
  put(join(project, 'package.json'), JSON.stringify({ name: 'bandwarp', devDependencies: { [KIT]: '^1.7.1', typescript: '5.9.3' } }, null, 2));
  put(join(project, `node_modules/${KIT}/package.json`), JSON.stringify({ name: KIT, version: '1.9.0' }));
  put(join(project, 'node_modules/.bin/claude-packs'), '#!/bin/sh\n');
  return { base, kit, project };
}

test('a project that pins the published kit is linked to the checkout: package.json, node_modules and its bin', () => {
  const { kit, project } = rig();
  const said = linkKit(project, kit, () => {});
  assert.equal(pins(project), 'file:../claude-packs');
  assert.equal(lstatSync(join(project, 'node_modules', KIT)).isSymbolicLink(), true);
  assert.equal(realpathSync(join(project, 'node_modules', KIT)), realpathSync(kit));
  assert.equal(realpathSync(join(project, 'node_modules/.bin/claude-packs')), realpathSync(join(kit, 'bin/claude-packs.mjs')));
  assert.equal(said.length, 3);
  assert.equal(parseJson<{ devDependencies: Record<string, string> }>(readText(join(project, 'package.json')))?.devDependencies.typescript, '5.9.3', 'the rest of package.json stays');
  assert.deepEqual(linkKit(project, kit, () => {}), [], 'a second run changes nothing');
});

test('run from a worktree of the project, the path is still relative to the project root, never to the worktree', () => {
  const { kit, project } = rig();
  const worktree = join(project, '.claude/worktrees/kit2install');
  const main = readText(join(project, 'package.json')) ?? '';
  put(join(worktree, 'package.json'), main);
  assert.equal(projectRoot(worktree), project);
  linkKit(worktree, kit, () => {});
  assert.equal(pins(worktree), 'file:../claude-packs', 'the checkout the command runs in is written');
  assert.equal(readText(join(project, 'package.json')), main, 'the main checkout\'s package.json is not touched (KWB-588)');
  assert.equal(realpathSync(join(project, 'node_modules', KIT)), realpathSync(kit), 'node_modules is the root\'s: a worktree has none');
});

test('a published package (no sources), a project that never depended on the kit, and the kit itself are left alone', () => {
  const { base, kit, project } = rig();
  const published = join(base, 'published');
  put(join(published, 'package.json'), JSON.stringify({ name: KIT, version: '2.0.0' }));
  assert.deepEqual(linkKit(project, published, () => {}), []);
  assert.equal(pins(project), '^1.7.1');
  const stranger = join(base, 'stranger');
  put(join(stranger, 'package.json'), JSON.stringify({ name: 'stranger' }));
  assert.deepEqual(linkKit(stranger, kit, () => {}), []);
  assert.equal(readText(join(stranger, 'package.json')), JSON.stringify({ name: 'stranger' }));
  assert.deepEqual(linkKit(kit, kit, () => {}), []);
});

// KWB-544: an install into a project linked to this checkout is refused when the checkout is not the kit's main
test('a project linked to an unfit checkout is refused before anything is written; an unlinked one is not judged', () => {
  const kit = kitRepo('2.1.17');
  gitIn(kit, 'switch', '-q', '-c', 'work/old');
  commitVersion(kit, '2.1.18');
  const project = scratchDir('kit-unfit-');
  put(join(project, 'package.json'), JSON.stringify({ devDependencies: { [KIT]: `file:${kit}` } }));
  assert.match(linkedRefusal(project, kit) ?? '', /not the kit's main/);
  assert.equal(linkedRefusal(project, scratchDir('other-kit-')), null, 'the project links another checkout than the one running');
  assert.equal(linkedRefusal(scratchDir('no-package-'), kit), null);
});
