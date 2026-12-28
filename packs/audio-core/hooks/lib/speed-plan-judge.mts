// The speed plan, read as build-only-what-the-plugin-plays defines it (KWB-560):
//   docs/speed-plan.md   a markdown table, one row a part of the machine: | part | on the machine | in the plug-in | why |
// The fate (the "in the plug-in" cell) starts with one of FATES; the why says what the plug-in has in the part's place, or the
// measurement that decided it. Pure functions: the hook reads the file.
import { tablesOf } from './census-tables.mts';

export const PLAN_HEADER = '| part | on the machine | in the plug-in | why |';
/** Every fate a part may have, as the rule lists them. */
export const FATES: readonly string[] = ['built', 'not built', 'value only', 'stub', 'on demand'];
const WANTED = ['part', 'on the machine', 'in the plug-in', 'why'];
const EMPTY = /^(?:-+|\?+|tbd|todo|n\/?a|none|\.\.\.)?$/i;

export interface PlanRow { part: string; fate: string; why: string; line: number }

/** The plan's rows, or the reason there are none: the first table holding the four columns. */
export function planOf(text: string): { rows: PlanRow[]; problem: string | null } {
  for (const table of tablesOf(text)) {
    const head = table[0]?.cells.map((c) => c.toLowerCase()) ?? [];
    const at = WANTED.map((w) => head.findIndex((h) => h === w || h.startsWith(w)));
    if (!at.every((i) => i >= 0)) continue;
    const [part, , fate, why] = at as [number, number, number, number];
    const rows = table.slice(1).map((r) => ({ part: r.cells[part] ?? '', fate: r.cells[fate] ?? '', why: r.cells[why] ?? '', line: r.line }));
    return { rows, problem: rows.length ? null : 'the plan\'s table has no rows: one row for every output, input, port, sensor, control, display, storage and background job' };
  }
  return { rows: [], problem: `no table with the columns ${PLAN_HEADER}` };
}

/** The fate a cell starts with, or null: "not built" is read before "built", "value only: MIDI CC" is "value only". */
export function fateOf(cell: string): string | null {
  const text = cell.replace(/[`*_]/g, '').trim().toLowerCase();
  const longest = [...FATES].sort((a, b) => b.length - a.length);
  return longest.find((f) => text === f || text.startsWith(`${f} `) || text.startsWith(`${f}:`) || text.startsWith(`${f},`) || text.startsWith(`${f};`)) ?? null;
}

/** The faults of a plan text, each naming its row: no table, a row with no part, no fate from the list, no why, a part twice. */
export function planFaults(text: string): string[] {
  const { rows, problem } = planOf(text);
  if (problem) return [problem];
  const faults: string[] = [];
  const seen = new Map<string, number>();
  for (const r of rows) {
    const name = r.part || `(no part, line ${r.line})`;
    if (EMPTY.test(r.part)) faults.push(`line ${r.line}: a row with no part named`);
    if (fateOf(r.fate) === null) faults.push(`${name} (line ${r.line}): "${r.fate}" is no fate; start the cell with one of ${FATES.join(', ')}`);
    if (EMPTY.test(r.why)) faults.push(`${name} (line ${r.line}): no why (what the plug-in has in its place, or the measurement that decided it)`);
    const key = r.part.toLowerCase();
    const first = seen.get(key);
    if (key && first !== undefined) faults.push(`${name} is listed twice (lines ${first} and ${r.line})`);
    else seen.set(key, r.line);
  }
  return faults;
}
