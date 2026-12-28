// kit.mts: the project's own claude-packs, found from any folder of the project, a worktree under .claude/worktrees included (KWB-359).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { fileURLToPath } from 'node:url';
import { kitBin, wrongKit } from '../../../packs/base/tools/kit.mts';
import { commitVersion, gitIn, KIT_PACKAGE, kitRepo } from '../../kit-repo-rig.mts';

test('a worktree under .claude/worktrees finds the main checkout\'s claude-packs, and a folder with none above it finds nothing', () => {
  const dir = scratchDir('kit-');
  const bin = join(dir, 'node_modules/.bin/claude-packs');
  put(bin, '#!/bin/sh\necho kit ran\n');
  chmodSync(bin, 0o755);
  put(join(dir, '.claude/worktrees/w1/package.json'), '{ "name": "project" }\n');
  assert.equal(kitBin(join(dir, '.claude/worktrees/w1')), bin);
  assert.equal(kitBin(dir), bin);
  assert.equal(kitBin(scratchDir('kit-none-')), null);
});

// KWB-367: in the kit's own checkout (its package.json names the kit) there is no node_modules/.bin/claude-packs: the kit is the
// checkout itself, so kit.mjs runs its bin/claude-packs.mjs, from the checkout and from a worktree under it
test('the kit\'s own checkout finds its own bin/claude-packs.mjs, from the checkout and from a worktree', () => {
  const dir = scratchDir('kit-self-');
  put(join(dir, 'package.json'), '{ "name": "@thedecipherist/claude-packs" }\n');
  put(join(dir, 'bin/claude-packs.mjs'), '// the kit\n');
  put(join(dir, '.claude/worktrees/w1/package.json'), '{ "name": "@thedecipherist/claude-packs" }\n');
  put(join(dir, '.claude/worktrees/w1/bin/claude-packs.mjs'), '// the kit\n');
  assert.equal(kitBin(dir), join(dir, 'bin/claude-packs.mjs'));
  assert.equal(kitBin(join(dir, '.claude/worktrees/w1')), join(dir, '.claude/worktrees/w1/bin/claude-packs.mjs'));
  put(join(dir, 'other/package.json'), '{ "name": "a-project" }\n');
  put(join(dir, 'other/bin/claude-packs.mjs'), '// not the kit\n');
  assert.equal(kitBin(join(dir, 'other')), join(dir, 'bin/claude-packs.mjs'), 'a bin of that name in a project that is not the kit is no kit');
});

// KWB-383 (bandwarp WB-1095): the lock said kit 2.0.0-dev and node_modules held 1.9.0, and every kit command and the status line ran 1.9.0
function projectWithKit(installed: string, locked: string): { project: string; bin: string } {
  const project = scratchDir('kit-lock-');
  const bin = join(project, 'node_modules/.bin/claude-packs');
  put(bin, '#!/bin/sh\necho kit ran\n');
  chmodSync(bin, 0o755);
  put(join(project, 'node_modules/@thedecipherist/claude-packs/package.json'), JSON.stringify({ name: '@thedecipherist/claude-packs', version: installed }));
  put(join(project, '.claude/claude-packs.lock.json'), JSON.stringify({ kit: locked, packs: ['base'], files: {} }));
  return { project, bin };
}

test('a node_modules kit whose version differs from the lock is refused, with how to relink', () => {
  const { project, bin } = projectWithKit('1.9.0', '2.0.0-dev');
  const why = wrongKit(bin, project, ['logs', 'crashes']);
  assert.match(why ?? '', /holds @thedecipherist\/claude-packs 1\.9\.0.*kit 2\.0\.0-dev.*did not run/s);
  assert.match(why ?? '', /npm install --save-dev @thedecipherist\/claude-packs@2\.0\.0-dev.*file:/s);
  assert.notEqual(wrongKit(bin, project, ['update']), null, 'an older kit never updates a project');
  assert.notEqual(wrongKit(bin, project, ['update', '--help']), null);
});

test('the kit the lock names runs; a newer kit may update the project to itself, and runs nothing else', () => {
  const same = projectWithKit('2.0.0-dev', '2.0.0-dev');
  assert.equal(wrongKit(same.bin, same.project, ['logs']), null);
  const newer = projectWithKit('2.1.0', '2.0.0-dev');
  assert.equal(wrongKit(newer.bin, newer.project, ['update']), null);
  assert.notEqual(wrongKit(newer.bin, newer.project, ['doctor']), null);
});

test('a worktree is judged by its own lock, found above where the command runs', () => {
  const { project, bin } = projectWithKit('1.9.0', '2.0.0-dev');
  put(join(project, '.claude/worktrees/w1/.claude/claude-packs.lock.json'), JSON.stringify({ kit: '2.0.0-dev', packs: [], files: {} }));
  assert.notEqual(wrongKit(bin, join(project, '.claude/worktrees/w1'), ['logs']), null);
});

test('a project with no lock, and no installed package, is not judged', () => {
  const dir = scratchDir('kit-nolock-');
  put(join(dir, 'node_modules/.bin/claude-packs'), '#!/bin/sh\n');
  assert.equal(wrongKit(join(dir, 'node_modules/.bin/claude-packs'), dir, ['logs']), null);
});

// KWB-473 (vsynthgt KF-1673): a worktree branched before a kit update keeps the old lock; `logs` (read, mark) touches only logs and must still run
test('logs runs under a kit that differs from the lock, with a warning; any other command is refused', () => {
  const { project } = projectWithKit('2.0.14', '2.0.4');
  const run = (...args: string[]) => spawnSync(process.execPath, [fileURLToPath(new URL('../../../packs/base/tools/kit.mts', import.meta.url)), ...args], { cwd: project, encoding: 'utf8' });
  const logs = run('logs', 'mark', 'd5f61dc3', 'wrong', 'why');
  assert.equal(logs.status, 0, logs.stderr);
  assert.match(logs.stdout, /kit ran/);
  assert.match(logs.stderr, /holds @thedecipherist\/claude-packs 2\.0\.14.*2\.0\.4.*Running `logs` anyway/s);
  const doctor = run('doctor');
  assert.equal(doctor.status, 2);
  assert.doesNotMatch(doctor.stdout, /kit ran/);
});

// KWB-544: the check is in the installed tool too, since a stale checkout runs its own old installer
test('update through kit.mjs is refused when the linked checkout is not on the kit\'s main; other commands run', () => {
  const kit = kitRepo('2.0.0-dev');
  gitIn(kit, 'switch', '-q', '-c', 'work/old');
  gitIn(kit, 'switch', '-q', 'main');
  commitVersion(kit, '2.0.0');
  gitIn(kit, 'switch', '-q', 'work/old');
  const { project } = projectWithKit('2.0.0-dev', '2.0.0-dev');
  put(join(project, 'package.json'), JSON.stringify({ devDependencies: { [KIT_PACKAGE]: `file:${kit}` } }));
  rmSync(join(project, 'node_modules', KIT_PACKAGE), { recursive: true });
  symlinkSync(kit, join(project, 'node_modules', KIT_PACKAGE), 'dir');
  const tool = fileURLToPath(new URL('../../../packs/base/tools/kit.mjs', import.meta.url));
  const run = (command: string) => spawnSync(process.execPath, [tool, command], { cwd: project, encoding: 'utf8' });
  const refused = run('update');
  assert.equal(refused.status, 2, refused.stdout + refused.stderr);
  assert.match(refused.stderr, /not the kit's main/);
  assert.doesNotMatch(refused.stdout, /kit ran/);
  assert.match(run('logs').stdout, /kit ran/);
});

// KWB-548 (vsynthgt KF-1810): after a ship the linked kit is newer than the lock, and the update that follows needs a worktree to run in
test('worktree add and link run under a kit newer than the lock, saying the update is due; under an older one they are refused', () => {
  const tool = fileURLToPath(new URL('../../../packs/base/tools/kit.mts', import.meta.url));
  const run = (project: string, ...args: string[]) => spawnSync(process.execPath, [tool, ...args], { cwd: project, encoding: 'utf8' });
  const newer = projectWithKit('2.1.18', '2.1.17').project;
  for (const args of [['worktree', 'add', 'kit', '--branch', 'work/kit', '--from', 'origin/main'], ['worktree', 'link', 'kit']]) {
    const r = run(newer, ...args);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /kit ran/);
    assert.match(r.stderr, /holds @thedecipherist\/claude-packs 2\.1\.18.*2\.1\.17.*update is due.*kit\.mjs update/s);
  }
  assert.equal(run(newer, 'doctor').status, 2);
  const older = run(projectWithKit('2.1.16', '2.1.17').project, 'worktree', 'add', 'kit');
  assert.equal(older.status, 2);
  assert.doesNotMatch(older.stdout, /kit ran/);
  assert.match(older.stderr, /did not run/);
});
