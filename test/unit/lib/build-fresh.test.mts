// lib/build-fresh.mts: an install from a source checkout never copies a stale build (KWB-382, bandwarp WB-1094: the checkout's
// build predated app-proof.mts, so app-proof was registered with no app-proof.mjs and every tool call crashed).
import assert from 'node:assert/strict';
import { utimesSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ensureFreshBuild, isSourceCheckout, staleBuild } from '../../../lib/build-fresh.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';

/** A checkout with one hook source, its build, and the build's memory (build/tsc.tsbuildinfo) written after it. */
function checkout(emitted: boolean): string {
  const root = scratchDir('build-fresh-');
  put(join(root, 'lib/cli.mts'), '// cli\n');
  put(join(root, 'packs/base/hooks/a.mts'), '// a\n');
  put(join(root, 'packs/base/hooks/types.d.mts'), '// a declaration, never emitted\n');
  if (emitted) for (const f of ['lib/cli.mjs', 'packs/base/hooks/a.mjs']) put(join(root, f), '// built\n');
  put(join(root, 'build/tsc.tsbuildinfo'), '{}');
  return root;
}
const at = (file: string, seconds: number): void => utimesSync(file, seconds, seconds);

test('a folder with no .mts is a published package, never a checkout, and is never judged stale', () => {
  const root = scratchDir('build-fresh-pkg-');
  put(join(root, 'lib/cli.mjs'), '// built\n');
  assert.equal(isSourceCheckout(root), false);
  assert.deepEqual(staleBuild(root), []);
});

test('a built checkout is fresh', () => {
  assert.deepEqual(staleBuild(checkout(true)), []);
});

test('a source with no emitted .mjs beside it is stale, and the file is named (the app-proof.mjs fault)', () => {
  const root = checkout(true);
  put(join(root, 'packs/base/hooks/app-proof.mts'), '// new source\n');
  assert.deepEqual(staleBuild(root), ['packs/base/hooks/app-proof.mjs is not built']);
});

test('a source changed after the last build is stale, though its .mjs exists', () => {
  const root = checkout(true);
  at(join(root, 'build/tsc.tsbuildinfo'), 1000);
  at(join(root, 'packs/base/hooks/a.mts'), 2000);
  assert.match(staleBuild(root)[0] ?? '', /changed after the last build/);
});

test('a stale checkout is built first, then judged again; a build that leaves a file out is refused naming `npm run build`', () => {
  const root = checkout(true);
  put(join(root, 'packs/base/hooks/app-proof.mts'), '// new source\n');
  let built = 0;
  const builds = ensureFreshBuild(root, () => { built += 1; put(join(root, 'packs/base/hooks/app-proof.mjs'), '// built\n'); put(join(root, 'build/tsc.tsbuildinfo'), '{ "built": true }'); at(join(root, 'build/tsc.tsbuildinfo'), Date.now() / 1000 + 5); return 0; });
  assert.equal(builds, true);
  assert.equal(built, 1);
  assert.equal(ensureFreshBuild(root, () => { throw new Error('a fresh build is never built again'); }), false);

  const broken = checkout(true);
  put(join(broken, 'packs/base/hooks/app-proof.mts'), '// new source\n');
  assert.throws(() => ensureFreshBuild(broken, () => 0), /app-proof\.mjs is not built.*npm run build/s);
  assert.throws(() => ensureFreshBuild(broken, () => 1), /the build failed.*npm run build/s);
});
