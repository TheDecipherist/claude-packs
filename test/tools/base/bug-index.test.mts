// bug-index (the tool, KWB-448, KWB-449): stats, query and export over a planted world, run as a program; the export is the same bytes twice.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { REPEAT_TASK, plantWorld } from '../../../packs/base/hooks/lib/bug-selftest.mts';

const TOOL = fileURLToPath(new URL('../../../packs/base/tools/bug-index.mts', import.meta.url));
const run = (dir: string, env: Record<string, string>, ...args: string[]) =>
  spawnSync(process.execPath, [TOOL, ...args], { encoding: 'utf8', cwd: dir, env: { ...process.env, ...env, CLAUDE_PROJECT_DIR: dir } });

test('stats, query and export run over a planted world', () => {
  const w = plantWorld('old');
  const stats = run(w.dir, w.env, 'stats').stdout;
  assert.match(stats, /entries: 12 /);
  assert.match(stats, /threshold: 0\.45/);
  const q = run(w.dir, w.env, 'query', REPEAT_TASK).stdout;
  assert.match(q, /vsynthgt\/KF-1611/);
  assert.match(run(w.dir, w.env, 'query', 'the weather today is mild').stdout, /nothing scores past 0\.45/);
  const k = run(w.dir, w.env, 'query', 'tail -f never ends a background job waited its completion notice').stdout;
  assert.match(k, new RegExp(`ends-by-itself @ ${w.fix.slice(0, 8)} \\(your kit: newer\\)`));
  assert.equal(run(w.dir, w.env, 'export').stdout, run(w.dir, w.env, 'export').stdout);
  assert.equal(run(w.dir, w.env, 'nonsense').status, 2);
});
