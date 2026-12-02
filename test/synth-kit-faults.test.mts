// The synth-kit-faults corpus (docs/workorders/synth-kit-faults/workorder.md W1): every VALID row of triage.md as a case of the
// input vsynthgt was wrongly refused, run through the kit as it stands. An open case (`fixed: false`) runs as todo: its failure is
// the order's measure, and its step's fix turns it to `fixed: true`, from then on judged like any test. A true-positive case is
// the refusal its hook exists for and is judged always.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { test } from 'node:test';
import { readJson } from '../packs/base/hooks/lib/json.mts';
import { CORPUS, KIT, projectOf, runCheck } from './synth-kit-faults-drivers.mts';
import type { Case } from './synth-kit-faults-drivers.mts';

const TRIAGE = join(KIT, 'docs/workorders/synth-kit-faults/triage.md');

function cases(): { file: string; c: Case }[] {
  return readdirSync(CORPUS, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.json') && !basename(f).startsWith('_')).sort()
    .map((file) => ({ file, c: readJson<Case>(join(CORPUS, file)) ?? { kf: file, cluster: '', step: '', why: 'not JSON', fixed: true, checks: [] } }));
}

const VALID_ROW = /^\| (KF-\d+) \| [^|]+ \| VALID \|/gm;
const valid = [...readFileSync(TRIAGE, 'utf8').matchAll(VALID_ROW)].map((m) => m[1] ?? '');
const all = cases();

test('the corpus holds one case for every VALID row of triage.md, and none it lacks', () => {
  // a W8 case is an UNKNOWN row of triage.md found VALID by W8 (W8-KF-<n>): it is no VALID row of the triage
  const held = new Set(all.filter(({ c }) => !c.truePositive && !c.kf.startsWith('W8-')).map(({ c }) => c.kf));
  assert.ok(valid.length > 0, 'triage.md lists no VALID row');
  assert.deepEqual(valid.filter((kf) => !held.has(kf)), [], 'VALID rows with no case');
  assert.deepEqual([...held].filter((kf) => !valid.includes(kf)), [], 'cases of no VALID row');
});

for (const { file, c } of all) {
  const label = `${c.truePositive ? 'still refused' : 'passes'}: ${c.kf} ${c.cluster} (${file})`;
  test(label, { todo: !c.truePositive && !c.fixed ? `open until ${c.step}` : false }, async () => {
    assert.ok(c.checks.length > 0, 'a case with no check measures nothing');
    const dir = projectOf(c);
    for (const check of c.checks) {
      const seen = await runCheck(check, dir);
      assert.ok(seen.ok, `${c.why}\n  ${check.kind} saw: ${seen.saw.slice(0, 600)}`);
    }
  });
}
