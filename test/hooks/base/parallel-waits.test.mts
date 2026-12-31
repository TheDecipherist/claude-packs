// parallel-waits (KWB-689): work that does not depend on what it waits for runs at once, one law read by one reader per
// language. The hook's contract (its selftest in an install, the worktree case, the emitted form), then the shared marker.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { commandWaits } from '../../../packs/base/hooks/lib/waits-shell.mts';
import { jsWaits } from '../../../packs/base/hooks/lib/waits-js.mts';
import { addedWaits, openWaits } from '../../../packs/base/hooks/lib/waits.mts';
import { write } from '../../fixtures/installs.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';

const LOOP = 'for (const f of files) {\n  const t = await read(f);\n  out.push(t);\n}\n';

holdsTheContract({
  hook: 'parallel-waits.mjs',
  dir: () => fixture('base'),
  same: (project) => ({ payload: write(join(project, 'tools/read.mjs'), LOOP), status: 2 }),
});

test('the marker is read the same in every comment form, on the line or the line above', () => {
  for (const marker of ['// in turn: order', '# in turn: order', '/* in turn: order */', '-- in turn: order']) {
    const src = `${marker}\n${LOOP}`;
    assert.deepEqual(openWaits(src, jsWaits(src)), [], marker);
  }
  assert.equal(openWaits(`// in turn:\n${LOOP}`, jsWaits(`// in turn:\n${LOOP}`)).length, 1, 'a marker with no reason');
});

test('a write is judged by what it adds: an existing wait moved down a line is not added', () => {
  const after = `const x = 1;\n${LOOP}`;
  assert.deepEqual(addedWaits(LOOP, jsWaits(LOOP), after, jsWaits(after)), []);
  assert.equal(addedWaits('', [], LOOP, jsWaits(LOOP)).length, 1);
});

test('a command through a wrapper is read for what it runs', () => {
  assert.equal(commandWaits('node .claude/tools/buildq.mjs ctest --test-dir build').length, 1);
  assert.equal(commandWaits('node .claude/tools/quiet-test.mjs python3 -m pytest -n auto a/test_a.py a/test_b.py').length, 0);
});
