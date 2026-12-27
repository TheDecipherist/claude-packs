// One line per project for the status line (typescript order W8.9, the user: "the status line grows a row per agent and crowds out the prompt").
// The tree of run-tree.mts is `status`'s: a project, its orders, an agent under each. The status line has room for one row a project:
//   SHOP   ████████░░░░░░░░░░░░  47%  40 of 76 items left · W3b The import · 4 agents  ⚙ 12 proc · 3.4 cpu · 1.2G ram
// its progress as the orders report it, the step the lead is on, how many agents run, and what the lead and the agents run, summed. Each agent
// is the monitor's (`claude-packs top`), never a row here.
import { projectGroups } from './run-tree.mts';
import type { Work } from './run-discovery.mts';
import { percent } from './run-progress.mts';
import type { OrderStatus } from './run-rows.mts';

/** One project's line: its name (with its machine), progress, the lead's step, its agents, and the lead's and agents' work summed. */
export interface ProjectLine {
  name: string; percent: number; left: string; step: string; agents: number; work: Work; finished: boolean;
  /** Live tasks outside any order (KWB-530), and whether the row has items to show progress by (false: loose work only). */
  tasks: number; progress: boolean;
}

/** A loose-only row's names: the first two tasks and how many more, `wsp-r34, w20fx +1`. */
const taskNames = (names: readonly string[]): string => `${names.slice(0, 2).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''}`;
const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

const NO_WORK: Work = { procs: 0, cores: 0, memMb: 0, queued: false };

const sumWork = (all: readonly (Work | null | undefined)[]): Work => all.reduce<Work>((sum, w) => (w
  ? { procs: sum.procs + (w.procs || 0), cores: sum.cores + (w.cores || 0), memMb: sum.memMb + (w.memMb || 0), queued: sum.queued || Boolean(w.queued) }
  : sum), NO_WORK);

/** The step an order's lead is on: its first step with items left, `W3b The import`; '' when none is left. */
const stepOf = (run: OrderStatus): string => {
  const current = run.steps.find((s) => s.done < s.items);
  return current ? [current.id, current.title].filter(Boolean).join(' ') : '';
};

/** One line for each project, the machine's name in front of a project on another machine; the orders of one project are one line. */
export function projectLines(runs: readonly OrderStatus[]): ProjectLine[] {
  return projectGroups(runs).map((g): ProjectLine => {
    const orders = g.runs.filter((r) => !r.loose);
    const tasks = g.runs.filter((r) => r.loose).flatMap((r) => r.agents);
    const taskWork = tasks.map((a) => a.work);
    if (orders.length === 0) {   // KWB-530: live work and no order: the project's row is its tasks
      return { name: g.name, percent: 0, progress: false, finished: false, tasks: tasks.length, agents: 0, step: taskNames(tasks.map((a) => a.name)),
        left: `${plural(tasks.length, 'task')} running`, work: sumWork([...g.runs.map((r) => r.leadWork), ...taskWork]) };
    }
    const open = orders.filter((r) => !r.finished);
    const items = orders.reduce((n, r) => n + r.items, 0);
    const done = orders.reduce((n, r) => n + r.done, 0);
    const first = open[0];
    return {
      name: g.name, percent: percent(done, items), finished: open.length === 0 && tasks.length === 0, progress: true, tasks: tasks.length,
      left: open.length === 0 ? 'done' : `${items - done} of ${items} items left`,
      step: first ? stepOf(first) : '',
      agents: open.reduce((n, r) => n + r.agents.length, 0),
      work: sumWork([...open.flatMap((r) => [r.leadWork, ...r.agents.map((a) => a.work)]), ...taskWork]),
    };
  });
}
