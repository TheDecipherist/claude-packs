// ends-by-itself (KWB-447): a command that never ends by itself carries a timer, in the foreground and the background alike, and
// wherever it runs (the missed case: a `cd` out of the project). The hook's contract, then the reader's rows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bash } from '../../fixtures/installs.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';
import { neverEnds } from '../../../packs/base/hooks/lib/never-ends.mts';

holdsTheContract({
  hook: 'ends-by-itself.mjs',
  dir: () => fixture('base'),
  same: (project) => ({ payload: bash('tail -n +1 -f build/book.docling.log', project), status: 2 }),
});

test('the commands that never end are found, with the reason', () => {
  assert.match(neverEnds('tail -n +1 -f x.docling.log')?.why ?? '', /tail -f/);
  assert.match(neverEnds('cd /elsewhere && tail -F x.log')?.why ?? '', /tail -f/);
  assert.match(neverEnds('docker compose -f c.yml logs --follow web')?.why ?? '', /logs/);
  assert.ok(neverEnds('sleep infinity'));
  assert.ok(neverEnds('npm run dev'));
  assert.ok(neverEnds("bash -c 'watch ls'"));
});

test('a timer, an end the tool has, and the quiet twins pass', () => {
  assert.equal(neverEnds('timeout 600 tail -f x.log'), null);
  assert.equal(neverEnds('gtimeout 600 npm run dev'), null);
  assert.equal(neverEnds('tail --pid=9 -f x.log'), null);
  assert.equal(neverEnds('ping -c 3 host'), null);
  assert.equal(neverEnds('git log --follow -- a'), null);
  assert.equal(neverEnds('grep -f pats.txt a; rm -f b; cp -f c d'), null);
  assert.equal(neverEnds('echo "tail -f and watch"'), null);
  assert.equal(neverEnds('yes | head -2'), null);
});
