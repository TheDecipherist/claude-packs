// The CLAUDE.md block's "right the first time" list (KWB-604): the refusals met most often, each with its rule and a correct example,
// for the hooks and checks the project has installed, in one order whatever the order of the data.
import { assert, test } from '../../kit-cli.mts';
import { FIRST_TIME, firstTimeLines } from '../../../lib/first-time.mts';
import { readFileSync } from 'node:fs';
import { fixture } from '../../fixtures/installs.mts';
import { join } from 'node:path';

const all = (): boolean => true;

test('the list is deterministic, most frequent first, and short (KWB-604)', () => {
  const lines = firstTimeLines(all);
  assert.deepEqual(lines, firstTimeLines(all, [...FIRST_TIME].reverse()));
  assert.ok(lines.length >= 10 && lines.length <= 15, String(lines.length));
  assert.match(lines[0] ?? '', /code-shape/);
  for (const row of FIRST_TIME) assert.ok(row.rule && row.example && row.count > 0, row.file);
});

test('a hook or check the project has not installed is left out', () => {
  assert.deepEqual(firstTimeLines(() => false), []);
  assert.ok(firstTimeLines((file) => file === 'hooks/code-shape.mjs').length === 1);
});

test('an install writes it into CLAUDE.md', () => {
  const text = readFileSync(join(fixture('base'), 'CLAUDE.md'), 'utf8');
  assert.match(text, /## Right the first time/);
  assert.match(text, /code-shape/);
});
