// Which of a lesson check's matches stand. Three things a check may declare, each read here, so the hook's loop stays one:
//   marker        `// <marker>: <reason>` on the line leaves it alone; the reason is required (KWB-347)
//   except        a pattern looked for anywhere in the file, filled from the match's named groups (`\k<type>`): found, the match
//                 is no fault (KWB-349: `ItemDraw patchTop;` declares a function where the file says `using ItemDraw = void (...)`)
//   layoutExcept  { "<layout key path>": "<pattern>" }: where the project's layout sets that key, a match whose text holds the
//                 pattern is no fault (KWB-350: a drawImage of art the project declares it reads at run time)
import type { Layout } from './types.d.mts';

/** What a check declares about its matches. */
export interface HitRules { marker?: string; except?: string; layoutExcept?: Readonly<Record<string, string>> }

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The value at a dotted key path of the layout (`guards.instrument.artwork`), or undefined. */
function at(layout: Readonly<Record<string, unknown>>, path: string): unknown {
  let v: unknown = layout;
  for (const k of path.split('.')) v = v !== null && typeof v === 'object' ? (v as Record<string, unknown>)[k] : undefined;   // a layout is the project's own keys
  return v;
}

/** Whether a match stands: not on a marked line, not excused by the file, not excused by the project's layout. */
export function standing(rules: HitRules, m: RegExpExecArray, lineText: string, text: string, layout: Layout | null): boolean {
  if (rules.marker && new RegExp(`(?://|#)\\s*${escape(rules.marker)}:\\s*\\S`).test(lineText)) return false;
  if (rules.except) {
    const filled = rules.except.replace(/\\k<(\w+)>/g, (_k, name: string) => escape(m.groups?.[name] ?? '\u0000'));
    if (new RegExp(filled, 'm').test(text)) return false;
  }
  for (const [path, pattern] of Object.entries(rules.layoutExcept ?? {})) {
    const set = layout ? at(layout, path) : undefined;
    if (set !== undefined && set !== null && set !== false && set !== '' && new RegExp(pattern).test(m[0])) return false;
  }
  return true;
}
