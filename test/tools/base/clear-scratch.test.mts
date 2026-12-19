// KWB-453: clear-scratch empties a folder inside the project's scratch folder, and refuses everything else (the project root,
// a folder outside the scratch folder, a link that leads out), removing a link inside as a link.
import { existsSync, mkdirSync, symlinkSync } from 'node:fs';
import { clearScratch } from '../../../packs/base/tools/clear-scratch.mts';
import { put, scratchProject } from '../../../packs/base/hooks/lib/selftest.mts';
import { assert, fresh, join, test } from '../../kit-cli.mts';

const clear = (dir: string, arg: string): { code: number; lines: string[] } => {
  const lines: string[] = [];
  return { code: clearScratch(dir, arg, dir, (l) => lines.push(l)), lines };
};

function project(): string {
  return scratchProject({ 'src/keep.txt': 'k\n', 'out/scratch/chase/one/a.log': 'a\n', 'out/scratch/chase/one/sub/b.log': 'b\n' }, {});
}

test('clear-scratch empties a folder inside out/scratch and keeps the folder', () => {
  const dir = project();
  const { code, lines } = clear(dir, 'out/scratch/chase/one');
  assert.equal(code, 0, lines.join('\n'));
  assert.ok(existsSync(join(dir, 'out/scratch/chase/one')) && !existsSync(join(dir, 'out/scratch/chase/one/a.log')) && !existsSync(join(dir, 'out/scratch/chase/one/sub')));
  assert.ok(existsSync(join(dir, 'src/keep.txt')));
});

test('clear-scratch refuses the project root, a folder outside out/scratch and a missing folder, and removes nothing', () => {
  const dir = project();
  for (const arg of ['.', 'src', 'out', '..', 'out/scratch/nope']) {
    const { code } = clear(dir, arg);
    assert.equal(code, 1, arg);
  }
  assert.ok(existsSync(join(dir, 'src/keep.txt')) && existsSync(join(dir, 'out/scratch/chase/one/a.log')));
});

test('clear-scratch refuses a link inside out/scratch that points out, and removes a link inside as a link', () => {
  const dir = project();
  const outside = fresh('outside-');
  put(join(outside, 'precious.txt'), 'p\n');
  symlinkSync(outside, join(dir, 'out/scratch/escape'));
  const refused = clear(dir, 'out/scratch/escape');
  assert.equal(refused.code, 1, refused.lines.join('\n'));
  assert.ok(existsSync(join(outside, 'precious.txt')));
  mkdirSync(join(dir, 'out/scratch/holder'), { recursive: true });
  symlinkSync(outside, join(dir, 'out/scratch/holder/link'));
  assert.equal(clear(dir, 'out/scratch/holder').code, 0);
  assert.ok(!existsSync(join(dir, 'out/scratch/holder/link')), 'the link is gone');
  assert.ok(existsSync(join(outside, 'precious.txt')), 'what it pointed at is untouched');
});

test('clear-scratch follows the layout\'s scratch folder', () => {
  const dir = scratchProject({ 'tmp/work/x.txt': 'x\n', 'out/scratch/y.txt': 'y\n' }, { scratch: 'tmp' });
  assert.equal(clear(dir, 'tmp/work').code, 0);
  assert.equal(clear(dir, 'out/scratch').code, 1);
});
