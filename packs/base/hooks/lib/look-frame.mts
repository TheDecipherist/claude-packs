// The frame rows of a look report (KWB-433): a page passes on how much work it does, not only on how it looks.
// An edit layer passed its look while a patch change took 1 to 2 s and a knob drag lagged: every write re-dimmed every control
// of nine pages, and each typed control re-laid out its page on a load. Nothing drawn was wrong, so no look row could see it.
// A report carries, measured on the real page by the project's frame bench (editor-frame-bench, or the project's equal):
//   "frame": { "idle": { "repaints": 0 },
//              "edit": { "p99_ms": 3.6, "budget_ms": 8, "updated": 4, "governed": 4 },
//              "load": { "p99_ms": 74, "budget_ms": 100, "layouts": 10, "pages": 10 } },
//   "frame_plants": { "update-all": "red" }
// "updated" is how many controls one edit re-read or redrew; "governed" how many read the edited value. "layouts" is how many
// times one load laid pages out; "pages" how many pages there are. No file and no git here: look-gate asks git, this judges.

/** The plant the frame gate must have been seen red on: every control updated on every edit, every page laid out per control. */
export const FRAME_PLANT = 'update-all';

type Obj = Record<string, unknown>;
const isObject = (v: unknown): v is Obj => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const listed = (names: readonly string[]): string => names.map((n) => `"${n}"`).join(', ');
const lacking = (row: Obj, keys: readonly string[]): string[] => keys.filter((k) => !num(row[k]));

/** Why a timed row (an edit or a load) does not pass, or null: its fields are numbers and its p99 is within its budget. */
function timedFault(name: string, row: unknown, counts: readonly [string, string]): string | null {
  if (!isObject(row)) return `its "frame" has no "${name}" row`;
  const absent = lacking(row, ['p99_ms', 'budget_ms', ...counts]);
  if (absent.length) return `its "frame" row "${name}" lacks ${listed(absent)} (numbers, measured)`;
  if ((row['p99_ms'] as number) > (row['budget_ms'] as number)) return `one ${name} takes ${String(row['p99_ms'])} ms at p99, over its budget of ${String(row['budget_ms'])} ms`;
  const [done, needed] = counts;
  if ((row[done] as number) > (row[needed] as number)) return `one ${name} did ${String(row[done])} ${done} where ${String(row[needed])} ${needed}: update only what reads what changed`;
  return null;
}

/** Why a report's frame rows do not let it pass, or null. */
export function frameFault(frame: unknown, plants: unknown): string | null {
  if (!isObject(frame) || !Object.keys(frame).length) {
    return 'it has no "frame" rows: measure the page\'s work with its frame bench (editor-frame-bench): repaints when idle, one edit\'s cost and how many controls it updated against how many read the value, one load\'s cost and how many layouts against how many pages';
  }
  const idle = frame['idle'];
  if (!isObject(idle) || !num(idle['repaints'])) return 'its "frame" has no "idle" row with "repaints" counted';
  if (idle['repaints'] !== 0) return `the page repaints ${String(idle['repaints'])} times while nothing moves`;
  const edit = timedFault('edit', frame['edit'], ['updated', 'governed']);
  if (edit) return edit;
  const load = timedFault('load', frame['load'], ['layouts', 'pages']);
  if (load) return load;
  const seen = isObject(plants) ? plants : {};
  if (seen[FRAME_PLANT] !== 'red') return `its frame gate was not seen red on "${FRAME_PLANT}" ("frame_plants"): a bench never seen to fail proves nothing`;
  return null;
}

/** A passing report's frame rows and plants, for the selftests and the unit tests to start from (KWB-433). */
export const FRAME = {
  frame: { idle: { repaints: 0 }, edit: { p99_ms: 3.6, budget_ms: 8, updated: 4, governed: 4 }, load: { p99_ms: 74, budget_ms: 100, layouts: 10, pages: 10 } },
  frame_plants: { 'update-all': 'red' },
};
