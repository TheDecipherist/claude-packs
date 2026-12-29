// crash-gate: a plug-in lands and releases only with a fresh crash report of the host's lifecycle paths (KWB-570). The hook's
// contract (its selftest drives real branches), then the report's faults, judged directly.
import assert from 'node:assert/strict';
import { CASES, faultOf, gateOf, judge } from '../../../packs/audio-core/hooks/lib/crash-report.mts';
import { bash } from '../../fixtures/installs.mts';
import { test } from '../../kit-cli.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';

holdsTheContract({
  hook: 'crash-gate.mjs',
  dir: () => fixture('audio-core'),
  same: (project) => ({ payload: { hook_event_name: 'PreToolUse', ...bash('git status', project) }, status: 0 }),
});

const LAYOUT = { folders: { audio: { path: 'src/audio' }, params: { path: 'src/params/' } }, concepts: {} };
const good = { code: 'k', verdict: 'pass', sanitizers: ['address', 'undefined'], hardened: true,
  cases: Object.fromEntries(CASES.map((c) => [c, { verdict: 'pass', plant: 'red' }])), pluginval: { verdict: 'pass', strictness: 10 } };

test('crash-gate: the code folders the layout has, a project\'s own, and off', () => {
  assert.deepEqual(gateOf(LAYOUT).code, ['src/audio/**', 'src/params/**']);
  assert.deepEqual(gateOf({ folders: {}, concepts: {} }).code, ['src/**', 'Source/**']);
  assert.equal(gateOf({ ...LAYOUT, crash: false }).off, true);
  assert.deepEqual(gateOf({ ...LAYOUT, crash: { report: 'out/c.json' } }), { off: false, declared: true, code: ['src/audio/**', 'src/params/**'], report: ['out/c.json'] });
});

test('crash-gate: what a report must carry', () => {
  const fault = (over: object): string => faultOf({ ...good, ...over }, 'k', 'r.json') ?? '';
  assert.equal(fault({}), '');
  assert.equal(fault({ cases: { ...good.cases, editor: { none: '[deferred] no editor' } } }), '');
  assert.match(fault({ cases: { ...good.cases, 'hostile-state': { verdict: 'fail', plant: 'red' } } }), /hostile-state.*"fail"/);
  assert.match(fault({ hardened: false }), /hardened/);
  assert.match(fault({ sanitizers: ['address'] }), /undefined sanitizers/);
  assert.match(fault({ pluginval: { verdict: 'pass', strictness: 5 } }), /strictness 10/);
  assert.match(fault({ pluginval: { verdict: 'missing' } }), /no "why"/);
  assert.match(fault({ code: 'old' }), /run the crash test again/);
});

test('crash-gate: among write-once reports the one for this code counts, never the newest by name', () => {
  const gate = gateOf(LAYOUT);
  const found = [{ path: 'build/evidence/b/crash.json', report: { ...good, code: 'old' } }, { path: 'build/evidence/a/crash.json', report: good }];
  assert.equal(judge(found, gate, 'k', 'work/x'), null);
  assert.match(judge([], gate, 'k', 'work/x') ?? '', /no crash report/);
});
