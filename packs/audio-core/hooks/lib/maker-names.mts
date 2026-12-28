// The makers' names a product never prints (KWB-552): on a panel, in an editor's strings, in an image prompt or a mock-up. A
// rebuild draws the machine's sections, controls and labels its own way; the maker's name and logo are a trademark it cannot
// carry. Makers only: a model's name (a rebuild named for its machine) is the project's decision, not this list's. Makers whose
// names are everyday words (Access, Boss, Nord, Vox, Sequential) are left out or kept only in a form no sentence uses
// (Sequential Circuits, LinnDrum), so plain English is never refused. One list, read by census-first and the mock-up studio.
//   makersIn(text, guard) -> each maker named in the text, once, in the case the text wrote it
//   makerFault(prompt, guard) -> the fault of a prompt that names one, or null
// layout.json "guards": { "makers": { "extra": [...], "allow": [...] } } adds names and lets a declared one through.

/** Instrument, effects and audio makers whose names and logos sit on hardware the house rebuilds. */
export const MAKERS: readonly string[] = [
  'Yamaha', 'Roland', 'Korg', 'Moog', 'Oberheim', 'Sequential Circuits', 'Dave Smith Instruments', 'Novation', 'Arturia',
  'Elektron', 'Waldorf', 'PPG', 'Alesis', 'Ensoniq', 'Kawai', 'Casio', 'Kurzweil', 'E-mu', 'E-MU Systems', 'Akai', 'Clavia',
  'Behringer', 'ARP Instruments', 'Fairlight', 'Synclavier', 'New England Digital', 'Crumar', 'Elka', 'Siel', 'Polivoks',
  'Formanta', 'Teenage Engineering', 'Modal Electronics', 'Ashun Sound Machines', 'Dreadbox', 'Studio Electronics',
  'LinnDrum', 'Oberheim Electronics', 'Technics', 'Lexicon', 'Eventide', 'TC Electronic', 'Quantec', 'Fender', 'Rhodes',
  'Wurlitzer', 'Hammond', 'Mellotron', 'Steinway', 'Hohner', 'Farfisa', 'Sony', 'Fostex', 'Tascam',
];

export interface MakerGuard { extra: readonly string[]; allow: readonly string[] }

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The makers named in a text, each once, by whole word in any letter case, the longest name first ("Sequential Circuits" before
 *  "Sequential"); a name in `allow` is let through. */
export function makersIn(text: string, guard: MakerGuard = { extra: [], allow: [] }): string[] {
  const allow = new Set(guard.allow.map((a) => a.toLowerCase()));
  const names = [...MAKERS, ...guard.extra].filter((n) => !allow.has(n.toLowerCase())).sort((a, b) => b.length - a.length);
  if (!names.length) return [];
  const word = new RegExp(`(?<!\\w)(?:${names.map(escape).join('|')})(?!\\w)`, 'gi');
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

/** A prompt's text as a model reads it: HTML comments and note lines ("> ...") taken out, the rest kept whole. */
export const promptText = (text: string): string => text.replace(/<!--[\s\S]*?-->/g, '').split('\n').filter((l) => !/^\s*>/.test(l)).join('\n');

/** The fault of a prompt that names a maker, or none: a model prints or imitates what it is told, so the name goes everywhere. */
export function makerFault(prompt: string, guard?: MakerGuard): string | null {
  const found = makersIn(promptText(prompt), guard);
  return found.length ? `the prompt names a maker (${found.map((f) => `"${f}"`).join(', ')}): a product never prints or imitates another `
    + 'maker\'s name, logo or trademark; describe the machine by its sections and controls, and leave the name out (rule no-maker-name-printed)' : null;
}
