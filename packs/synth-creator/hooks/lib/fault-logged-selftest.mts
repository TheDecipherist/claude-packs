// fault-logged's rows for an entry no tool call shows (KWB-657): a script writes it in one of the project's worktrees, so only git
// and the file's own time say the turn made it.
import { utimesSync } from 'node:fs';
import { join } from 'node:path';
import { toJson } from './json.mts';
import { git, put, runHook, scratchProject } from './selftest.mts';
import type { VerdictRow } from './types.d.mts';

const LOG = 'workflow-bugs.md';

/** A project with one linked worktree whose log is committed; the turn's prompt is stamped a minute ago. */
export function worktreeRows(hookFile: string): VerdictRow[] {
  const dir = scratchProject({ [LOG]: '| WB-1 | old |\n', '.gitignore': '.claude/\n*.jsonl\n' });
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', LOG, '.gitignore');
  git(dir, 'commit', '-q', '-m', 'base', '--date=2026-01-01T00:00:00Z');
  const wt = join(dir, '.claude/worktrees/kit');
  git(dir, 'worktree', 'add', '-q', '-b', 'work/kit', wt);
  const stop = (name: string): number => {
    const file = join(dir, `${name}.jsonl`);
    const entries = [
      { type: 'user', timestamp: new Date(Date.now() - 60_000).toISOString(), message: { content: 'go' } },
      { type: 'assistant', message: { content: [{ type: 'text', text: 'I found a bug: the gate counts the last slot twice.' }] } },
    ];
    put(file, `${entries.map((e) => toJson(e)).join('\n')}\n`);
    return runHook(hookFile, dir, { hook_event_name: 'Stop', transcript_path: file }).status ?? -1;
  };
  const log = join(wt, LOG);
  const before = new Date(Date.now() - 3_600_000);
  for (const written of [join(dir, LOG), log]) utimesSync(written, before, before);   // checked out before the turn
  const untouched = stop('untouched');
  put(log, '| WB-2 | left from an earlier turn |\n| WB-1 | old |\n');
  utimesSync(log, before, before);
  const stale = stop('stale');
  put(log, '| WB-3 | written by a script |\n| WB-1 | old |\n');
  const uncommitted = stop('uncommitted');
  git(wt, 'commit', '-q', '-m', 'log it', '--', LOG);
  const committed = stop('committed');
  return [
    ['KWB-657: a worktree whose log the turn left alone holds no entry', untouched, 2],
    ['KWB-657: nor does a change from before the turn', stale, 2],
    ['KWB-657: an entry a script wrote in a worktree counts', uncommitted, 0],
    ['KWB-657: and so does one already committed there this turn', committed, 0],
  ];
}
