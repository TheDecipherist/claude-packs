// The checkouts whose logs a project is judged by (KWB-550), for the command's log readers and the refusal watcher.
import { readdirSync, realpathSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { commonGitDir, isWorktreeOfProject } from './project.mjs';
const real = (p) => { try {
    return realpathSync(p);
}
catch {
    return p;
} };
/** The main checkout first, then each worktree of it under .claude/worktrees/. A hook logs in the checkout its session stands
 *  in, so a refusal may sit in any of them. Only `dir` when it is no git checkout. */
export function checkoutsOf(dir) {
    const common = commonGitDir(dir);
    if (common === null)
        return [dir];
    const main = basename(common) === '.git' ? dirname(common) : real(dir);
    const trees = join(main, '.claude', 'worktrees');
    let names = [];
    try {
        names = readdirSync(trees).sort();
    }
    catch { /* no worktree yet */ }
    const all = [main, ...names.map((n) => join(trees, n)).filter((w) => isWorktreeOfProject(main, w))];
    return all.some((c) => real(c) === real(dir)) ? all : [...all, dir];
}
