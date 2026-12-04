// build-folder.mts (KWB-406): the build folder a command writes, and one job at a time on it. Every case runs on its own
// folders and planted pids, so no test meets the machine's real builds.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildFolderOf, holdFolder } from '../../../packs/base/hooks/lib/build-folder.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { toJson } from '../../../packs/base/hooks/lib/json.mts';

const PRESETS = toJson({
  version: 6,
  configurePresets: [
    { name: 'base', hidden: true, binaryDir: '${sourceDir}/build/${presetName}' },
    { name: 'dev', inherits: 'base' },
    { name: 'flat', binaryDir: 'out/flat' },
  ],
  buildPresets: [{ name: 'dev', configurePreset: 'dev' }, { name: 'flat', configurePreset: 'flat' }],
});

test('the folder a build or a configure writes, from its arguments and the presets', () => {
  const cwd = scratchDir('build-folder-');
  put(join(cwd, 'CMakePresets.json'), PRESETS);
  const cases: [readonly string[], string | null][] = [
    [['cmake', '--build', '--preset', 'dev', '--target', 'x'], join(cwd, 'build/dev')],
    [['cmake', '--build', '--preset=flat'], join(cwd, 'out/flat')],
    [['cmake', '--build', 'build/other', '-j', '4'], join(cwd, 'build/other')],
    [['cmake', '--preset', 'dev'], join(cwd, 'build/dev')],
    [['cmake', '-S', '.', '-B', 'b2'], join(cwd, 'b2')],
    [['cmake', '-Bb3'], join(cwd, 'b3')],
    [['/usr/bin/ninja', '-C', 'build/dev'], join(cwd, 'build/dev')],
    [['make', '-C', 'm'], join(cwd, 'm')],
    [['ctest', '--preset', 'dev'], null],
    [['sh', '-c', 'exit 0'], null],
    [['cmake', '--build', '--preset', 'missing'], null],
  ];
  for (const [args, want] of cases) assert.equal(buildFolderOf(args, cwd), want, args.join(' '));
});

test('a folder held by a live job waits; a dead holder\'s hold is taken; another folder never waits', () => {
  const dir = scratchDir('build-folder-lock-');
  const said: string[] = [];
  const live = new Set([4242]);
  const alive = (pid: number): boolean => live.has(pid);
  const release = holdFolder(dir, '/a', 4242, alive, (line) => said.push(line));
  holdFolder(dir, '/b', 4343, alive, (line) => said.push(line))();   // another folder: at once
  assert.equal(said.length, 0, 'nothing waited');
  live.delete(4242);   // the holder dies without letting go
  const second = holdFolder(dir, '/a', 4444, alive, (line) => said.push(line));
  assert.equal(said.length, 0, 'a dead holder is never waited for');
  second();
  release();   // the dead holder's release after its hold was taken: removes nothing that is not there
  assert.equal(existsSync(join(dir, 'folders')), true);
});
