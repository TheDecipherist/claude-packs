// KWB-624: a build was handed to the user stale, unsigned or without its inputs. The handover tool on a scratch project: a stale
// stamp, a missing input and a key that does not play are findings; all holding gives a green report at HEAD.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { fixture } from '../../fixtures/installs.mts';
import { git } from '../../kit-cli.mts';

const TOOL = join(fixture('synth-creator'), '.claude/tools/handover.mjs');
const headOf = (dir: string): string => git(dir, 'rev-parse', 'HEAD').trim();

test('a stale stamp, a missing input and a silent key are findings; all holding is a green report at HEAD', () => {
  const dir = scratchDir('handover-');
  const layout = (play: string): void => put(join(dir, '.claude/layout.json'), JSON.stringify({ handover: {
    app: '/bin/ls', stamp: 'build/stamp.txt', required: ['env:FIRMWARE'], settings: 'user/settings.xml',
    play: ['sh', '-c', play] } }));
  layout('grep -q volume "$HANDOVER_SETTINGS"');
  put(join(dir, 'user/settings.xml'), 'volume\n');
  put(join(dir, 'README.md'), 'x\n');
  git(dir, 'init', '-q');
  git(dir, 'add', 'README.md');
  git(dir, 'commit', '-q', '-m', 'one');
  const run = (env: Record<string, string>): { code: number | null; said: string } => {
    const r = spawnSync('node', [TOOL], { cwd: dir, encoding: 'utf8', env: { PATH: process.env['PATH'], CLAUDE_PROJECT_DIR: dir, ...env } });
    return { code: r.status, said: r.stdout + r.stderr };
  };
  put(join(dir, 'build/stamp.txt'), 'deadbee\n');
  const stale = run({});
  assert.equal(stale.code, 1);
  assert.match(stale.said, /stamped deadbee/);
  assert.match(stale.said, /required input not set: env:FIRMWARE/);
  put(join(dir, 'build/stamp.txt'), `built ${headOf(dir).slice(0, 10)}\n`);
  layout('false');
  assert.match(run({ FIRMWARE: '/x' }).said, /did not start and play a key/);
  layout('grep -q volume "$HANDOVER_SETTINGS"');
  assert.equal(run({ FIRMWARE: '/x' }).code, 0);
  const report = JSON.parse(readFileSync(join(dir, '.claude/state/handover.json'), 'utf8')) as { ok: boolean; head: string };
  assert.deepEqual([report.ok, report.head], [true, headOf(dir)]);
});
