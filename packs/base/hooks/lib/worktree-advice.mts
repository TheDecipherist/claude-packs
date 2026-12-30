// worktree-advice: when a new worktree is asked for (`git worktree add`, or an agent brief that wants one), one line names an idle
// built worktree to use instead (KWB-585). Advice only: inside-the-project says it and lets the call through.
import { dirname, relative, resolve } from 'node:path';
import { survey } from './idle-worktree.mts';
import { commonGitDir } from './project.mts';
import type { GitEnv, GitGuards } from './remote-heads.mts';
import type { HookEvent } from './types.d.mts';

const GIT_ADD = /(?:^|[;&|\n]\s*)git\s+(?:-C\s+\S+\s+)?worktree\s+add\b/;
const BRIEF_WANTS = /\bgit\s+worktree\s+add\b|\b(?:new|fresh|own|separate)\s+(?:git\s+)?worktree\b/i;

export function asksForWorktree(event: HookEvent): boolean {
  const i = event.tool_input ?? {};
  if (event.tool_name === 'Bash') return GIT_ADD.test(String(i['command'] ?? ''));
  if (event.tool_name !== 'Agent' && event.tool_name !== 'Task') return false;
  return i['isolation'] === 'worktree' || BRIEF_WANTS.test(String(i['prompt'] ?? ''));
}

export function worktreeAdvice(event: HookEvent, root: string, cwd: string, env: GitEnv, guards: GitGuards = {}): string | null {
  if (!asksForWorktree(event)) return null;
  const common = commonGitDir(root);
  if (!common) return null;
  const main = dirname(resolve(root, common));
  for (const found of survey(main, { env, guards, caller: cwd })) {
    if (found.why !== null) continue;
    return `inside-the-project: ${relative(main, found.tree)} is idle and already holds a built build folder (${found.built.map((d) => relative(found.tree, d)).join(', ')}). ` +
      'Reuse it (`node .claude/tools/kit.mjs worktree add <name> --branch <b> --from origin/<trunk>` switches it to the new branch): a fresh worktree\'s first build is the slow path.';
  }
  return null;
}
