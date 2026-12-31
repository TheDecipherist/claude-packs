// A session reads its hooks from the folder it started in ($CLAUDE_PROJECT_DIR). Started in a worktree, it runs that branch's
// .claude, so a fix landed on the trunk reaches it only once the worktree merges the trunk (KWB-637): the session start says so.
//   lagNote(projectDir, env) -> what to say | null (no worktree, or its .claude holds everything the trunk's does)
import { gitOut } from './git-run.mjs';
import { commonGitDir, isWorktreeOfProject } from './project.mjs';
import { trunkOf } from './trunk.mjs';
import { dirname } from 'node:path';
export function lagNote(projectDir, env) {
    const common = commonGitDir(projectDir);
    if (common === null || !isWorktreeOfProject(dirname(common), projectDir))
        return null;
    const git = (...args) => gitOut(args, { cwd: projectDir, env })?.trim() ?? '';
    const { name } = trunkOf(projectDir, env);
    let worst = null;
    for (const ref of [name, `origin/${name}`]) {
        const commits = Number(git('rev-list', '--count', `HEAD..${ref}`, '--', '.claude'));
        // the same content by another commit (a cherry-pick) is no lag
        if (commits > (worst?.commits ?? 0) && git('diff', '--name-only', 'HEAD', ref, '--', '.claude') !== '')
            worst = { ref, commits };
    }
    if (!worst)
        return null;
    return `kit-fresh: this session reads its hooks from ${projectDir} (CLAUDE_PROJECT_DIR), and its .claude lacks ${worst.commits} ` +
        `commit(s) that ${worst.ref} has: a fix landed there does not reach this session until it is merged: ` +
        `git -C ${projectDir} merge ${worst.ref}`;
}
