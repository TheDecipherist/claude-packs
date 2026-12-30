// KWB-636: the ceiling counted jobs, not the processes a job starts itself. A rig run starts six busy processes on a grant of two:
// at most two use a core at once, and every one of them still finishes.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { holdStep, secondsOf, type HoldState } from '../../../packs/base/hooks/lib/governor-hold.mts';

const GOVERNED = join(import.meta.dirname, '../../../packs/base/tools/governed.mts');
// a batch of six, each busy until it has used 3 s of its own CPU
const RIG = `
import { spawn } from 'node:child_process';
const busy = 'const s = process.cpuUsage(); while (process.cpuUsage(s).user < 3e6) {}';
let done = 0;
for (let i = 0; i < 6; i += 1) spawn(process.execPath, ['-e', busy]).on('exit', (code) => { done += code === 0 ? 1 : 100; if (done >= 6) process.exit(done === 6 ? 0 : 1); });
console.log('cores ' + process.env.CLAUDE_PACKS_CORES);
`;

test('a rig run starting six busy processes is held to its share of two, and all six finish', async () => {
  const dir = scratchDir('governed-hold-');
  put(join(dir, 'rig.mjs'), RIG);
  const env = { ...process.env, CLAUDE_PACKS_GOVERNOR_DIR: scratchDir('cp-governor-'), CLAUDE_PACKS_GOVERNOR_CORES: '8', CLAUDE_PACKS_GOVERNOR_LOAD: '0' };
  delete (env as Record<string, string | undefined>)['CLAUDE_PACKS_GOVERNED'];
  const run = spawn(process.execPath, [GOVERNED, '--for', 'other', '--want', '2', '--', process.execPath, 'rig.mjs'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let said = '';
  run.stdout.on('data', (d) => { said += String(d); });
  run.stderr.on('data', (d) => { said += String(d); });
  const running: number[] = [];
  const look = setInterval(() => {
    const rows = spawnSync('ps', ['-axo', 'stat=,command='], { encoding: 'utf8' }).stdout.split('\n');
    const mine = rows.filter((l) => l.includes('cpuUsage') && !l.includes('rig.mjs'));
    if (mine.length > 0) running.push(mine.filter((l) => !/^\s*[TZ]/.test(l)).length);
  }, 500);
  const code = await new Promise<number | null>((done) => run.on('exit', done));
  clearInterval(look);
  assert.equal(code, 0, said);
  assert.match(said, /cores 2/);
  // the first looks come before the hold's first tick; after it, never more than the share
  const held = running.slice(5);
  assert.ok(held.length > 3, `too few looks: ${running.join(' ')}`);
  assert.ok(Math.max(...held) <= 2, `running at once: ${running.join(' ')}`);
});

test('the hold stops the newest past the share, resumes one as a place frees, and reads ps times', () => {
  const rows = (ids: number[], cpu: number) => [{ pid: 1, ppid: 0, pgid: 1, stat: 'S', cpu: 0 }, ...ids.map((pid) => ({ pid, ppid: 1, pgid: 1, stat: 'R', cpu }))];
  const state: HoldState = { seen: new Map(), stopped: new Set() };
  assert.deepEqual(holdStep(rows([2, 3, 4, 5], 0), state, 2, 1000), { stop: [4, 5], resume: [] });
  assert.deepEqual(holdStep(rows([3, 4, 5], 1), state, 2, 2000), { stop: [], resume: [4] });
  assert.equal(secondsOf('1-02:03:04.50'), 86400 + 7384.5);
});
