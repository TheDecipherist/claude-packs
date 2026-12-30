// The counts behind lib/first-time.mts: the refusals of the named projects not judged wrong, per hook and per lesson check, the
// most frequent first. Run it, then put the numbers into the table: node scripts/first-time-counts.mts <project dir>...
import { asRecord } from '../packs/base/hooks/lib/json.mts';
import { readJsonlEverywhere } from '../lib/logs-read.mts';

const counts = new Map<string, number>();
for (const dir of process.argv.slice(2)) {
  const wrong = new Set(readJsonlEverywhere(dir, 'verdicts').map(asRecord).filter((v) => v?.['verdict'] === 'wrong').map((v) => v?.['id']));
  for (const r of readJsonlEverywhere(dir, 'refusals').map(asRecord)) {
    if (!r || r['code'] !== 2 || wrong.has(r['id'])) continue;
    const ids = r['hook'] === 'lesson-checks' ? [...String(r['reason']).matchAll(/^\s*\[([a-z0-9-]+)\]/gm)].map((m) => m[1]) : [r['hook']];
    for (const id of new Set(ids)) counts.set(String(id), (counts.get(String(id)) ?? 0) + 1);
  }
}
for (const [id, n] of [...counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b)).slice(0, 25)) console.log(`${n}\t${id}`);
