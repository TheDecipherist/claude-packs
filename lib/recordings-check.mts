// doctor's word on recordings (KWB-641): red for a recordings folder inside the repo, and for a record variable (a name holding
// CAPTURE, ORACLE, RECORD, EMU or RUNS) pointing inside .claude/worktrees, where a clean-up takes what a gate reads.
import { relative, isAbsolute } from 'node:path';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';
import { recordingsOf } from '../packs/base/hooks/lib/recordings.mts';
import { real } from '../packs/base/hooks/lib/project.mts';
import type { Env } from '../packs/base/hooks/lib/types.d.mts';

const NAME = '[A-Z][A-Z0-9_]*(?:CAPTUR|ORACLE|RECORD|EMU|RUNS)[A-Z0-9_]*';
const POINTED = new RegExp(`\\b(${NAME})\\b[^\\n]{0,80}\\.claude/worktrees/`);

export function recordingsProblems(projectDir: string, env: Env): string[] {
  const out: string[] = [];
  const folder = recordingsOf(projectDir, env['HOME']);
  if (folder !== null) {
    const rel = relative(real(projectDir), real(folder));
    if (rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))) out.push(`layout.json "recordings" (${folder}) is inside the repo: name a folder outside it and every worktree`);
  }
  const listed = gitRun(['grep', '-nIE', '\\.claude/worktrees/', '--', ':!.claude', ':!*.md'], { cwd: projectDir, env, timeoutMs: 30_000 });
  for (const line of listed.ok ? listed.stdout.split('\n') : []) {
    const name = POINTED.exec(line)?.[1];
    if (name) out.push(`${line.split(':').slice(0, 2).join(':')}: ${name} points inside .claude/worktrees: keep what a gate reads in the recordings folder (layout.json "recordings")`);
  }
  for (const [name, value] of Object.entries(env)) {
    if (new RegExp(`^${NAME}$`).test(name) && String(value).includes('.claude/worktrees/')) out.push(`the environment's ${name} points inside .claude/worktrees: point it at the recordings folder`);
  }
  return out.slice(0, 10);
}
