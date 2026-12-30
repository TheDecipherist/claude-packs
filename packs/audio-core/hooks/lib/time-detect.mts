// What a write adds that is timed, and which rows cover it (KWB-625): read by time-law and, for a file's kind, time-gate.
import { matchesAny } from './glob.mts';
import { CLOCK, rhythm, rows, strings } from './time-manifest.mts';
import type { Destination, TimeManifest } from './time-manifest.mts';

const CODE = /\.(?:c|cc|cpp|cxx|h|hh|hpp|mm)$/;
const NOT_PRODUCT = /(^|\/)(?:tests?|tools|bench|docs|design|\.claude|third_party|vendor|external|build|out)\//;
const DSP_FOLDERS = /(^|\/)(?:dsp|engines|audio)\//;
const TIMED_ID = 'time|rate|delay|attack|decay|release|speed|period|tempo|sync|arp';
const PARAMETER = new RegExp(`(?:AudioParameter(?:Float|Int|Choice|Bool)\\b[^;{}]*?|"id"\\s*:\\s*)["']([\\w.-]*(?:${TIMED_ID})[\\w.-]*)["']`, 'gi');
const TIMED_WORD = /\b(?!\w*sample_?rate)(?:\w*(?:delay|lfo|mod|rate|time|attack|decay|release|predelay|period|step|gate|arp)\w*(?:Ms|Seconds|Secs?|Hz|_ms|_hz)|noteValue|noteDivision|delayTime|arpRate|lfoRate)\b/gi;

/** True for a file of the product that can hold a timed part: its code, and a parameter table under data/. */
export const judged = (rel: string): boolean => !NOT_PRODUCT.test(rel) && (CODE.test(rel) || /(^|\/)data\/.*\.json$/.test(rel));

/** The timed parameter ids a text declares. */
export const parametersIn = (text: string): string[] => [...text.matchAll(PARAMETER)].map((m) => m[1] ?? '');
/** The words of a DSP file that are a time or a rate. */
export const timedWords = (rel: string, text: string): string[] => (DSP_FOLDERS.test(rel) && CODE.test(rel)
  ? [...new Set([...text.matchAll(TIMED_WORD)].map((m) => m[0]).filter((w) => !/sample_?rate/i.test(w)))] : []);

const covers = (row: Destination, rel: string): boolean => matchesAny(rel, strings(row.files));

/** What a write ADDS that has no row: each new timed parameter, and a DSP file that gains its first time or rate. */
export function unlisted(manifest: TimeManifest | null, rel: string, before: string, after: string): string[] {
  const had = new Set(parametersIn(before));
  const listed = new Set(rows(manifest).flatMap((r) => [String(r.id), ...strings(r.params)]));
  const said = parametersIn(after).filter((id) => !had.has(id) && !listed.has(id)).map((id) => `the timed parameter "${id}"`);
  const words = timedWords(rel, after);
  if (words.length > 0 && timedWords(rel, before).length === 0 && !rows(manifest).some((r) => covers(r, rel))) {
    said.push(`a block with a time or a rate (${words.slice(0, 3).join(', ')}) in ${rel}`);
  }
  return said;
}

/** The rhythm rows covering `rel` whose files, read by `textOf`, nowhere take their tempo from the one clock. */
export function deaf(manifest: TimeManifest | null, files: readonly string[], textOf: (rel: string) => string | null, rel?: string): string[] {
  return rhythm(manifest).filter((row) => rel === undefined || covers(row, rel)).flatMap((row) => {
    const own = files.filter((f) => covers(row, f) && CODE.test(f));
    const texts = own.map(textOf).filter((t): t is string => t !== null);
    return texts.length > 0 && !texts.some((t) => CLOCK.test(t)) ? [`${String(row.id)} (${own.slice(0, 3).join(', ')})`] : [];
  });
}
