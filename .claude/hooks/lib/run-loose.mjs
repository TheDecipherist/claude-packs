// A project's live work that no running order covers (KWB-530, vsynthgt KF-1795). RUNS found a project only through a work
// order, so an agent driven from a brief (vsynthgt's WSP rounds on work/W19-wsp-r34, no order W19) never showed, however much
// ran there. The user: "The statusbar should always show what is currently running for a project. It shouldnt show a million
// lines. but a project line like VSYNTHGT and then a number of tasks running". Each project a live session works in gets one
// loose run whose agents are its tasks: the agent worktrees touched within the hour or with a process in them, minus those an
// order already counts. run-projects.mts folds it into the project's one row.
//   looseRuns(projects, runs, { nowMs, trees, procs }) -> [OrderStatus with loose: true, one per project with a task]
import { workIn } from './run-discovery.mjs';
export const LOOSE_MS = 60 * 60_000; // a worktree git wrote in within this long is a running task, as an order's agent is
const taskOf = (t) => ({ name: t.name, step: null, title: t.branch ?? '', now: '', state: null, updated: null,
    percent: null, beat: null, path: t.path, stale: false, fresh: false });
/** One loose run for each project with a running task no order covers; none for a project with nothing running. */
export function looseRuns(projects, runs, { nowMs, trees, procs }) {
    const counted = new Set(runs.flatMap((r) => r.agents.map((a) => a.path)));
    return projects.flatMap((project) => {
        const own = trees(project).filter((t) => !counted.has(t.path));
        const work = workIn(own.map((t) => t.path), procs);
        const tasks = own.filter((t) => nowMs - t.touched < LOOSE_MS || (work?.[t.path]?.procs ?? 0) > 0);
        if (tasks.length === 0)
            return [];
        return [{ project, order: '', loose: true, steps: [], agents: tasks.map(taskOf), items: 0, done: 0, percent: 0, source: 'live work',
                finished: false, lead: null }];
    });
}
