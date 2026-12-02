// compile-cache.mts: which build folders a command builds, and which compile without the shared cache (KWB-112).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { join } from 'node:path';
import { foldersBuiltBy, namesCcache, uncached, uncachedBuild } from '../../../packs/base/hooks/lib/compile-cache.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';

test('foldersBuiltBy: cmake --build and ninja -C, a leading cd, quoted text left out', () => {
  assert.deepEqual(foldersBuiltBy('cmake --build build -j8', '/p'), ['/p/build']);
  assert.deepEqual(foldersBuiltBy('cd /q && ninja -C out/r', '/p'), ['/q/out/r']);
  assert.deepEqual(foldersBuiltBy('cmake --build /abs/b', '/p'), ['/abs/b']);
  assert.deepEqual(foldersBuiltBy('echo "cmake --build nope"', '/p'), []);
  assert.deepEqual(foldersBuiltBy('ls', '/p'), []);
});

test('uncached: a configured C++ build with no ccache launcher; a launcher in the cache or in the rules is cached', () => {
  const none = scratchDir('cc-');
  assert.equal(uncached(none), false);                                                 // not configured
  put(join(none, 'CMakeCache.txt'), 'CMAKE_C_COMPILER:FILEPATH=/cc\n');
  assert.equal(uncached(none), false);                                                 // no C++
  put(join(none, 'CMakeCache.txt'), 'CMAKE_CXX_COMPILER:FILEPATH=/c++\n');
  assert.equal(uncached(none), false);                                                 // a configure that stopped: nothing to build (KWB-324)
  put(join(none, 'CMakeFiles/Makefile2'), 'all:\n');
  assert.equal(uncached(none), true);                                                  // the planted fault: generated, and no launcher
  put(join(none, 'CMakeCache.txt'), 'CMAKE_CXX_COMPILER:FILEPATH=/c++\nCMAKE_CXX_COMPILER_LAUNCHER:STRING=/bin/ccache\n');
  assert.equal(uncached(none), false);
  put(join(none, 'CMakeCache.txt'), 'CMAKE_CXX_COMPILER:FILEPATH=/c++\n');
  put(join(none, 'build.ninja'), 'LAUNCHER = ccache\n');
  assert.equal(uncached(none), false);
});

test('uncachedBuild: the first uncached folder, null when ccache is missing', () => {
  const dir = scratchDir('cc-');
  put(join(dir, 'b/CMakeCache.txt'), 'CMAKE_CXX_COMPILER:FILEPATH=/c++\n');
  put(join(dir, 'b/build.ninja'), 'build a.o: CXX a.cpp\n');
  assert.equal(uncachedBuild('cmake --build b', dir, () => true), join(dir, 'b'));
  assert.equal(uncachedBuild(`cd ${dir}/elsewhere; cd ..; cmake --build b`, '/p', () => true), join(dir, 'b'));   // each cd, KWB-322
  assert.equal(uncachedBuild('cmake --build b', dir, () => false), null);
  assert.equal(uncachedBuild('ls', dir, () => true), null);
});

test('KWB-370: uncached reads a build.ninja past 8 MB whole; the launcher past the cap, or across a chunk end, is found', () => {
  const dir = scratchDir('cc-');
  put(join(dir, 'CMakeCache.txt'), 'CMAKE_CXX_COMPILER:FILEPATH=/c++\n');
  const pad = 'build a.o: CXX a.cpp\n'.repeat(400000);                                  // about 8.8 MB
  put(join(dir, 'build.ninja'), pad);
  assert.equal(uncached(dir), true);                                                    // big, and no launcher
  put(join(dir, 'build.ninja'), `${pad}  LAUNCHER = /opt/homebrew/bin/ccache\n`);
  assert.equal(uncached(dir), false);                                                   // the launcher past the 8 MB cap
  const edge = join(dir, 'edge.ninja');
  put(edge, `${'x'.repeat((1 << 20) - 3)}ccache`);                                      // the word spans a chunk's end
  assert.equal(namesCcache(edge), true);
  assert.equal(namesCcache(join(dir, 'missing')), false);
});
