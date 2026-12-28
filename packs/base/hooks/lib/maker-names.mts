// The makers' names a product never prints (KWB-552): on a panel, in an editor's strings, in an image prompt or a mock-up. A
// rebuild draws the machine's sections, controls and labels its own way; the maker's name and logo are a trademark it cannot carry.
// One list, read by no-maker-name (the hook), census-first and the mock-up studio's checks. Makers only: a model's name (the
// product's own name, e.g. a rebuild named for its machine) is the project's decision, not this list's.
//   makersIn(text, extra, allow) -> each maker named in the text, once, in the case the text wrote it
// layout.json "guards": { "makers": { "extra": [...], "allow": [...] } } adds names and lets a declared one through.

/** Instrument, effects and audio makers whose names and logos sit on hardware the house rebuilds. */
export const MAKERS: readonly string[] = [
  'Yamaha', 'Roland', 'Korg', 'Moog', 'Oberheim', 'Sequential', 'Sequential Circuits', 'Dave Smith Instruments', 'Novation', 'Arturia',
  'Elektron', 'Waldorf', 'PPG', 'Alesis', 'Ensoniq', 'Kawai', 'Casio', 'Kurzweil', 'E-mu', 'E-MU Systems', 'Akai', 'Clavia', 'Nord',
  'Access', 'Behringer', 'ARP Instruments', 'EMS', 'Fairlight', 'Synclavier', 'New England Digital', 'Crumar', 'Elka', 'Siel', 'Jen',
  'Polivoks', 'Formanta', 'Teenage Engineering', 'Modal Electronics', 'Ashun Sound Machines', 'Dreadbox', 'Studio Electronics',
  'Linn', 'LinnDrum', 'Oberheim Electronics', 'Technics', 'Boss', 'Lexicon', 'Eventide', 'TC Electronic', 'Quantec', 'EMT',
  'Fender', 'Rhodes', 'Wurlitzer', 'Hammond', 'Mellotron', 'Steinway', 'Hohner', 'Vox', 'Farfisa', 'Sony', 'Fostex', 'Tascam',
];

export interface MakerGuard { extra: readonly string[]; allow: readonly string[] }

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The makers named in a text, each once, by whole word in any letter case, the longest name first ("Sequential Circuits" before
 *  "Sequential"); a name in `allow` is let through. */
export function makersIn(text: string, guard: MakerGuard = { extra: [], allow: [] }): string[] {
  const allow = new Set(guard.allow.map((a) => a.toLowerCase()));
  const names = [...MAKERS, ...guard.extra].filter((n) => !allow.has(n.toLowerCase())).sort((a, b) => b.length - a.length);
  if (!names.length) return [];
  const word = new RegExp(`(?<![\\w-])(?:${names.map(escape).join('|')})(?![\\w-])`, 'gi');
  const found = new Map<string, string>();
  for (const m of text.matchAll(word)) if (!found.has(m[0].toLowerCase())) found.set(m[0].toLowerCase(), m[0]);
  return [...found.values()];
}

/** layout.json "guards": { "makers": { "extra", "allow" } }, read loosely: a missing or odd value is an empty list. */
export function makerGuardOf(guards: unknown): MakerGuard {
  const own = guards !== null && typeof guards === 'object' ? (guards as Record<string, unknown>)['makers'] : undefined;
  const o = own !== null && typeof own === 'object' ? own as Record<string, unknown> : {};
  const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x !== '') : []);
  return { extra: list(o['extra']), allow: list(o['allow']) };
}
