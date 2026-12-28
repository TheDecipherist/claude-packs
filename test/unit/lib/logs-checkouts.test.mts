// KWB-550 (vsynthgt KF-1811): a refusal is logged in the checkout the session stands in (CLAUDE_PROJECT_DIR), and `logs` run from a
// worktree read only the worktree's own logs: "0 refusal(s)" minutes after build-guard refused. `logs` reads the main checkout and
// every worktree of it, from any of them.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { logsCommand, logsSummary } from '../../../lib/logs.mjs';
import { put, readText } from '../../../packs/base/hooks/lib/files.mts';
import { bashOf, commitFiles, git, runHook, scratchProject } from '../../../packs/base/hooks/lib/selftest.mts';
import { fixture } from '../../fixtures/installs.mts';

const row = (id: string): string => `${JSON.stringify({ id, t: `2026-01-01T00:00:0${id.length}Z`, hook: 'h', code: 2, command: id, reason: 'no' })}\n`;

/** A git project with one worktree under .claude/worktrees/w. */
function withWorktree(): { main: string; wt: string } {
  const main = scratchProject({ '.gitignore': '.claude/\n' });
  git(main, 'init', '-q');
  commitFiles(main, 'one', { 'a.txt': 'one\n' });
  git(main, 'worktree', 'add', '-q', '.claude/worktrees/w', '-b', 'work/w');
  return { main, wt: join(main, '.claude/worktrees/w') };
}

const listed = (dir: string): string[] => {
  const said: string[] = [];
  logsCommand(dir, ['refusals', '--open'], (l: string) => said.push(l));
  return said;
};

test('a refusal logged in the main checkout is listed and judged from a worktree, and the other way round (KWB-550)', () => {
  const { main, wt } = withWorktree();
  put(join(main, '.claude/logs/refusals.jsonl'), row('inmain'));
  put(join(wt, '.claude/logs/refusals.jsonl'), row('inworktree'));
  for (const dir of [wt, main]) assert.equal(listed(dir).at(-1), '2 refusal(s)', dir);
  assert.equal(logsCommand(wt, ['mark', 'inmain', 'wrong', 'fine'], () => 0), 0);
  assert.equal(logsCommand(main, ['mark', 'inworktree', 'right', 'planted'], () => 0), 0);
  // a verdict is written to the main checkout, which outlives the worktree
  assert.match(readText(join(main, '.claude/logs/verdicts.jsonl')) ?? '', /"inmain"[\s\S]*"inworktree"/);
  for (const dir of [wt, main]) assert.equal(listed(dir).at(-1), '0 refusal(s)', dir);
  assert.equal(logsSummary(wt).rows.find((r) => r.hook === 'h')?.refused, 2);
});

test('every build-guard refusal through the runner is a line of the refusal log, listed from a worktree (KWB-550)', () => {
  const { main, wt } = withWorktree();
  const guard = join(fixture('synth-creator'), '.claude/hooks/build-guard.mjs');
  put(join(main, 'home/.claude/agent-cap-state.json'), JSON.stringify({ s: { kinds: { a1: 'light' } } }));
  const refused = [
    runHook(guard, main, bashOf('buildq cmake --build build', wt)),
    runHook(guard, main, bashOf('cmake --build build --target X', wt)),
    runHook(guard, main, { ...bashOf('buildq cmake --build build --target X', wt), session_id: 's', agent_id: 'a1' }, [], { HOME: join(main, 'home') }),
  ];
  assert.deepEqual(refused.map((r) => r.status), [2, 2, 2]);
  const said = listed(wt);
  assert.equal(said.at(-1), '3 refusal(s)', said.join('\n'));
});
