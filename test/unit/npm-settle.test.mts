// KWB-526 (after KWB-513): npm takes minutes to serve a version it accepted with a 202, so the publish step waits for `npm view` on a
// bounded timer, reads a 409 "previously staged" as the same version already sent, and says a version still unserved at the timer's
// end is staged (run the ship again later), never that the publish failed. Judged with a fake registry and a fake clock.
import { assert, test } from '../kit-cli.mts';
import { publishAndSettle, publishOutcome } from '../../scripts/npm-settle.mts';

const STAGED = 'npm error code E409\nnpm error 409 Conflict - PUT https://registry.npmjs.org/@thedecipherist%2fclaude-packs - Cannot publish over previously staged version "2.1.5".';
const ACCEPTED = 'npm notice Publishing to https://registry.npmjs.org/ with tag latest and public access\nnpm notice Your package is being processed and may take a few minutes to become available.';

test('a publish is sent, staged (the 409 of a version already sent) or failed', () => {
  assert.equal(publishOutcome(0, ACCEPTED), 'sent');
  assert.equal(publishOutcome(1, STAGED), 'staged');
  assert.equal(publishOutcome(1, 'npm error code E403\nnpm error 403 Forbidden'), 'failed');
});

/** A registry that serves the version after `after` views, and a clock that only counts the waits. */
function fake(after: number, publish: { status: number; output: string }) {
  let views = 0;
  const waits: number[] = [];
  return {
    waits, views: () => views,
    deps: { publish: () => publish, view: () => (++views > after ? '2.1.5' : ''), wait: (ms: number) => { waits.push(ms); } },
  };
}

test('after a 202 the step waits until npm serves the version, polling on its interval', () => {
  const f = fake(3, { status: 0, output: ACCEPTED });
  const r = publishAndSettle('2.1.5', f.deps, { intervalMs: 30_000, limitMs: 25 * 60_000 });
  assert.equal(r.ok, true, r.message);
  assert.deepEqual(f.waits, [30_000, 30_000, 30_000]);
});

test('a re-run that meets "previously staged" waits the same way and counts the version published once npm shows it', () => {
  const f = fake(2, { status: 1, output: STAGED });
  const r = publishAndSettle('2.1.5', f.deps, { intervalMs: 30_000, limitMs: 25 * 60_000 });
  assert.equal(r.ok, true, r.message);
  assert.match(r.message, /staged/);
});

test('a version still unserved at the timer\'s end is staged, to be finished by running the ship again, and the wait is bounded', () => {
  const f = fake(1_000, { status: 0, output: ACCEPTED });
  const r = publishAndSettle('2.1.5', f.deps, { intervalMs: 30_000, limitMs: 5 * 60_000 });
  assert.equal(r.ok, false);
  assert.match(r.message, /not yet served/);
  assert.match(r.message, /run the ship again/);
  assert.doesNotMatch(r.message, /publish failed/);
  assert.equal(f.waits.length, 10, 'five minutes at thirty seconds');
});

test('a real failure stops at once with npm\'s own words, and nothing waits', () => {
  const f = fake(0, { status: 1, output: 'npm error code E403\nnpm error 403 Forbidden' });
  const r = publishAndSettle('2.1.5', f.deps, { intervalMs: 30_000, limitMs: 25 * 60_000 });
  assert.equal(r.ok, false);
  assert.match(r.message, /403 Forbidden/);
  assert.deepEqual(f.waits, []);
});
