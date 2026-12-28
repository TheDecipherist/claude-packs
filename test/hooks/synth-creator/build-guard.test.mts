// build-guard: a build outside the queue is refused, through the queue it passes. The hook's contract, then the refusals that sat in the
// old root test files.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { bashOf, runHook } from '../../../packs/base/hooks/lib/selftest.mts';
import { bash } from '../../fixtures/installs.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';

holdsTheContract({
  hook: 'build-guard.mjs',
  dir: () => fixture('synth-creator'),
  same: () => ({ payload: bash('cmake --build build -j8'), status: 2 }),
});

// KWB-549 (vsynthgt KF-1811): the count is what ctest runs, fixture setups included, and the refusal says so. A real CTest folder,
// written by hand (ctest reads CTestTestfile.cmake with no build).
test('a refusal for a count past 30 names the fixture tests ctest adds to the ones the pattern picks (KWB-549)', () => {
  const dir = scratchDir('ctest-fixtures-');
  const add = (name: string, prop: string): string => `add_test(${name} "true")\nset_tests_properties(${name} PROPERTIES ${prop} "f")\n`;
  const picked = Array.from({ length: 28 }, (_, i) => add(`pick_${i}`, 'FIXTURES_REQUIRED')).join('');
  const setups = Array.from({ length: 6 }, (_, i) => add(`made_${i}`, 'FIXTURES_SETUP')).join('');
  put(join(dir, 'b/CTestTestfile.cmake'), picked + setups);
  const r = runHook(join(fixture('synth-creator'), '.claude/hooks/build-guard.mjs'), dir, bashOf("buildq ctest --test-dir b -R '^pick_'", dir));
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /matches 34 tests \(28 the pattern picks, 6 fixture tests ctest adds\)/);
});
