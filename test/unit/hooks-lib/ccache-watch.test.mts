// ccache-watch.mts (KWB-581): a compiler cache near full, or one that began to throw entries out, is said once a session, with the
// command that raises it. ccache's figures and the disk's free space are planted; the state is kept in a scratch cache folder.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recommendedBytes, sizeBytes } from '../../../packs/base/hooks/lib/ccache.mts';
import type { CacheFigures } from '../../../packs/base/hooks/lib/ccache.mts';
import { watchCache } from '../../../packs/base/hooks/lib/ccache-watch.mts';
import { scratchDir } from '../../../packs/base/hooks/lib/files.mts';

const GB = 1e9;
const figures = (used: number, max: number, cleanups: number): CacheFigures => ({ used: used * GB, max: max * GB, cleanups, dir: '/nowhere' });

function watcher(): (session: string, now: CacheFigures | null, free?: number) => string {
  const env = { CLAUDE_PACKS_CACHE_DIR: scratchDir('ccw-') };
  return (session, now, free = 800) => watchCache({ env, session, read: () => now, free: () => free * GB });
}

test('sizes: ccache\'s own units, and the recommended size is a fifth of the free disk, at most 100 GB, rounded down', () => {
  assert.equal(sizeBytes('10.0 GB'), 10 * GB);
  assert.equal(sizeBytes('5.0 GiB'), 5 * 2 ** 30);
  assert.equal(sizeBytes('100G'), 100 * GB);
  assert.equal(sizeBytes('0'), 0);
  assert.equal(recommendedBytes(800 * GB), 100 * GB);
  assert.equal(recommendedBytes(240 * GB), 40 * GB);
  assert.equal(recommendedBytes(60 * GB), 12 * GB - 2 * GB);
  assert.equal(recommendedBytes(44 * GB), 8 * GB);
});

test('a healthy cache and a machine with no ccache say nothing', () => {
  const look = watcher();
  assert.equal(look('a', figures(20, 100, 0)), '');
  assert.equal(look('a', null), '');
});

test('92% full: how much, that it evicts builds, ask the user, the exact command; once a session', () => {
  const look = watcher();
  const said = look('a', figures(9.2, 10, 514));
  assert.match(said, /9\.2 GB of 10\.0 GB \(92%\)/);
  assert.match(said, /evict/);
  assert.match(said, /[Aa]sk the user/);
  assert.match(said, /ccache -M 100G/);
  assert.match(said, /outside the project/);
  assert.equal(look('a', figures(9.5, 10, 520)), '');
  assert.notEqual(look('b', figures(9.5, 10, 520)), '');
});

test('cleanups that grew since the last look are said, under 90% too; a first look, a reset and a new size are a new start', () => {
  const look = watcher();
  assert.equal(look('a', figures(70, 100, 514)), '');          // the first look: nothing to compare with
  assert.match(look('b', figures(80, 100, 517)), /514 -> 517/);
  assert.equal(look('c', figures(80, 100, 517)), '');          // no more since
  assert.equal(look('d', figures(1, 100, 0)), '');             // ccache -z
  assert.equal(look('e', figures(8, 120, 40)), '');            // the user raised it: the old count says nothing
});

test('no larger size to recommend (disk short, or already past it): said with no command', () => {
  const look = watcher();
  const said = look('a', figures(9.5, 10, 0), 30);
  assert.match(said, /95%/);
  assert.doesNotMatch(said, /ccache -M/);
  assert.match(said, /30 GB free/);
});
