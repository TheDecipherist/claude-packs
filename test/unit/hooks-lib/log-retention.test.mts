// Rotated logs stay plain for 14 days, then move into their month's compressed archive; nothing is ever deleted (KWB-606). The
// plain copy goes only once the archive holds it byte for byte, and `logs` reads the archive as it read the file.
import { toJson } from '../../../packs/base/hooks/lib/json.mts';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { assert, fresh, join, mkdirSync, test, writeFileSync } from '../../kit-cli.mts';
import { archiveLogs } from '../../../packs/base/hooks/lib/log-retention.mts';
import { logsCommand } from '../../../lib/logs.mts';

const NOW = Date.parse('2026-12-30T12:00:00Z');
const OLD = 'refusals-20261210-120000.jsonl';
const RECENT = 'events-20261225-120000.jsonl';
const refusal = (id: string): string => `${toJson({ id, t: '2026-12-10T00:00:00Z', hook: 'h', code: 2, reason: `no ${id}` })}\n`;

function logs(): { dir: string; at: (name: string) => string } {
  const dir = fresh('retention-');
  mkdirSync(join(dir, '.claude/logs'), { recursive: true });
  const at = (name: string): string => join(dir, '.claude/logs', name);
  writeFileSync(at(OLD), refusal('r1'));
  writeFileSync(at(RECENT), 'x\n');
  return { dir, at };
}

test('a 20-day-old log moves into its month\'s archive, a 5-day-old one stays plain, and `logs` reads it back (KWB-606)', () => {
  const { dir, at } = logs();
  assert.equal(archiveLogs(join(dir, '.claude/logs'), { now: NOW }).archived, 1);
  assert.equal(existsSync(at(OLD)), false);
  assert.equal(gunzipSync(readFileSync(at(`archive/2026-12/${OLD}.gz`))).toString(), refusal('r1'));
  assert.ok(existsSync(at(RECENT)));
  const said: string[] = [];
  logsCommand(dir, ['refusals'], (l: string) => said.push(l));
  assert.match(said.join('\n'), /no r1/);
});

test('the plain copy stays when the archive does not hold it byte for byte', () => {
  const { dir, at } = logs();
  mkdirSync(at('archive/2026-12'), { recursive: true });
  writeFileSync(at(`archive/2026-12/${OLD}.gz`), gzipSync('something else'));
  assert.equal(archiveLogs(join(dir, '.claude/logs'), { now: NOW }).archived, 0);
  assert.equal(readFileSync(at(OLD), 'utf8'), refusal('r1'));
  assert.equal(gunzipSync(readFileSync(at(`archive/2026-12/${OLD}.gz`))).toString(), 'something else');
});

test('nothing leaves an archive at any age', () => {
  const { dir, at } = logs();
  const folder = join(dir, '.claude/logs');
  archiveLogs(folder, { now: NOW });
  archiveLogs(folder, { now: NOW + 10 * 365 * 86_400_000 });
  assert.deepEqual(readdirSync(at('archive/2026-12')).sort(), [`${RECENT}.gz`, `${OLD}.gz`].sort());
});
