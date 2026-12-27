// KWB-530 (vsynthgt KF-1795): a project's live work outside any work order still has its one row on the status line. The
// user: "The statusbar should always show what is currently running for a project. It shouldnt show a million lines. but a
// project line like VSYNTHGT and then a number of tasks running". The worktrees, the clock and the processes are planted, so
// no test reads this machine's.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { scratchDir } from '../../packs/base/hooks/lib/files.mts';
import { writeJson } from '../../packs/base/hooks/lib/json.mts';
import { sessionOrders } from '../../packs/base/hooks/lib/run-claudes.mts';
import type { Proc, Worktree } from '../../packs/base/hooks/lib/run-discovery.mts';
import { looseRuns } from '../../packs/base/hooks/lib/run-loose.mts';
import { projectLines } from '../../packs/base/hooks/lib/run-projects.mts';
import type { AgentStatus, OrderStatus } from '../../packs/base/hooks/lib/run-rows.mts';
import { runsSegments } from '../../packs/base/tools/statusline-runs.mts';
import { fresh } from '../kit-cli.mts';

const NOW = Date.parse('2026-12-27T04:00:00Z');
const HOUR = 60 * 60_000;
const P = '/u/projects/vsynthgt';
const tree = (name: string, touched: number, branch = `work/${name}`): Worktree => ({ name, path: `${P}/.claude/worktrees/${name}`, branch, touched });
const proc = (cwd: string): Proc => ({ pid: 1, cpu: 95, rssKb: 512 * 1024, cwd, queued: false });
const agent = (name: string): AgentStatus => ({ name, step: 'W1', title: '', now: '', state: null, updated: null, percent: 50, beat: null,
  path: `${P}/.claude/worktrees/${name}`, stale: false, fresh: false, work: null });
const order = (project: string, agents: AgentStatus[] = []): OrderStatus => ({ project, order: 'rebuild', steps: [{ id: 'W1', title: 'The import', items: 10, done: 4, agent: null }],
  agents, items: 10, done: 4, percent: 40, source: 'status.json', finished: false, lead: null, leadWork: null });

test('a project with a live session and no live order: its worktrees touched in the hour, or with a process, are its tasks', () => {
  const trees = [tree('wsp-r34', NOW - 2 * HOUR), tree('w20fx', NOW - 5 * 60_000), tree('cold', NOW - 3 * HOUR), tree('kf-statusbar', NOW - 60_000)];
  const runs = looseRuns([P], [], { nowMs: NOW, trees: () => trees, procs: [proc(`${P}/.claude/worktrees/wsp-r34/tools`)] });
  assert.equal(runs.length, 1, 'one run for the project, never one per task');
  assert.equal(runs[0]?.loose, true);
  assert.deepEqual(runs[0]?.agents.map((a) => a.name).sort(), ['kf-statusbar', 'w20fx', 'wsp-r34'], 'cold (3 h, no process) is not running');
  assert.equal(runs[0]?.items, 0);
});

test('a worktree an order already counts is not a loose task, and a project with nothing running gets no run', () => {
  const trees = [tree('agent-a', NOW - 60_000), tree('idle', NOW - 2 * HOUR)];
  assert.deepEqual(looseRuns([P], [order(P, [agent('agent-a')])], { nowMs: NOW, trees: () => trees, procs: [] }), []);
});

test('a session in a project with no live order still names its project', () => {
  const dir = fresh('loose-');
  mkdirSync(join(dir, 'docs/workorders/old'), { recursive: true });
  const found = sessionOrders({ ps: '7 claude', cwds: () => new Map([[7, dir]]), platform: 'darwin', nowMs: Date.now(), trees: () => [] });
  assert.deepEqual(found.runs, []);
  assert.deepEqual(found.projects, [dir]);
});

test('the status line draws one VSYNTHGT row with its task count and names, beside a project whose orders show', () => {
  const loose = looseRuns([P], [], { nowMs: NOW, trees: () => [tree('wsp-r34', NOW - 60_000), tree('w20fx', NOW - 60_000), tree('kf-statusbar', NOW - 60_000)], procs: [] });
  const an1x = order('/u/projects/yamaha_an1x');
  const lines = projectLines([an1x, ...loose]);
  assert.deepEqual(lines.map((l) => [l.name, l.tasks]), [['YAMAHA_AN1X', 0], ['VSYNTHGT', 3]]);
  const cache = join(scratchDir('loose-row-'), 'runs.json');
  writeJson(cache, { runs: [an1x, ...loose], unreachable: [], updated: new Date(NOW).toISOString() });
  const rows = runsSegments(cache, NOW, (t: string) => t, 'none');
  assert.equal(rows.length, 2, rows.join('\n'));
  assert.match(rows[1] ?? '', /^VSYNTHGT +3 tasks running · wsp-r34, w20fx \+1$/);
  assert.match(rows[0] ?? '', /YAMAHA_AN1X .*40%.*6 of 10 items left/);
});

test('a project whose orders show and that has loose tasks says so on its own row', () => {
  const loose = looseRuns([P], [], { nowMs: NOW, trees: () => [tree('wsp-r34', NOW - 60_000)], procs: [] });
  const cache = join(scratchDir('loose-mixed-'), 'runs.json');
  writeJson(cache, { runs: [order(P), ...loose], unreachable: [], updated: new Date(NOW).toISOString() });
  const rows = runsSegments(cache, NOW, (t: string) => t, 'none');
  assert.equal(rows.length, 1, rows.join('\n'));
  assert.match(rows[0] ?? '', /VSYNTHGT .*40%.*6 of 10 items left.*\+1 task/);
});
