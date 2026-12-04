// KWB-394: the user's picture stop. look-stop signs only a passing report for the code as it stands, lists what is signed (each
// picture, each side by side, each departure from the pictures), and writes the stop beside the report for look-gate to read.
import { readFileSync } from 'node:fs';
import { sign } from '../../../packs/base/tools/look-stop.mts';
import { git, put, scratchProject } from '../../../packs/base/hooks/lib/selftest.mts';
import { workingKey } from '../../../packs/base/hooks/lib/look-key.mts';
import { assert, join, test } from '../../kit-cli.mts';

const LOOK = { name: 'home', reference: 'design/home.webp', code: ['src/ui/**'] };
const REPORT = 'build/evidence/looks/home.json';

function project(): { dir: string; key: string } {
  const dir = scratchProject({ 'src/ui/Card.cpp': 'v1\n', 'design/home.webp': 'x' }, { looks: [LOOK] });
  git(dir, 'init', '-q', '-b', 'main');
  return { dir, key: workingKey(dir, process.env, LOOK) };
}
const signed = (dir: string, note = ''): { code: number; lines: string[] } => {
  const lines: string[] = [];
  return { code: sign(dir, 'home', note, (l) => lines.push(l), new Date('2026-12-04T10:00:00Z')), lines };
};

test('look-stop signs a passing report for the code as it stands, with its waivers and the user\'s note', () => {
  const { dir, key } = project();
  put(join(dir, REPORT), JSON.stringify({ verdict: 'pass', code: key, side_by_sides: ['out/sbs-home.png'], waivers: [{ what: 'extra tab', why: 'the firmware has it' }] }));
  const { code, lines } = signed(dir, 'tabs look right now');
  assert.equal(code, 0);
  assert.ok(lines.some((l) => /departs from the pictures: extra tab/.test(l)), 'the departure is shown before it is signed');
  assert.ok(lines.some((l) => /side by side: out\/sbs-home\.png \(missing\)/.test(l)), 'a side by side not on disk is said');
  const stop = JSON.parse(readFileSync(join(dir, 'build/evidence/looks/home.stop.json'), 'utf8'));
  assert.deepEqual([stop.by, stop.code, stop.waivers, stop.said], ['user', key, ['extra tab'], 'tabs look right now']);
});

test('look-stop refuses a failing report, a report for other code, no report, and an unknown look', () => {
  const { dir, key } = project();
  assert.equal(signed(dir).code, 1, 'no report: the gate has not run');
  put(join(dir, REPORT), JSON.stringify({ verdict: 'fail', code: key }));
  assert.equal(signed(dir).code, 1);
  put(join(dir, REPORT), JSON.stringify({ verdict: 'pass', code: '0123456789abcdef' }));
  assert.match(signed(dir).lines.join('\n'), /run the look gate first/);
  assert.equal(sign(dir, 'nope', '', () => undefined, new Date()), 2);
});
