// shape: the one reader of design/shape.json and the number rule (claude-packs 0.9.0; KWB-1: a hard-coded "slot 2" came
// from one spec sentence, spread through briefs and tests, and got past a check scoped to the engine folders).
// Everything in a project is ONE (a fixed thing, reached by a frozen id) or MANY (N instances of one shape, reached only by
// a generator or a loop). A literal instance of a concept, anywhere, is allowed only as an example, a selector or a constant;
// anything else is refused with "example, rule, or constant?". Every shape hook reads the manifest through this file, which
// holds the finder and the messages and re-exports the rest (typescript W3 L3 split it by job):
//   shape-model   the manifest: readShape, normaliseShape, validateShape, parts, SHAPE_FILE, EMPTY_SHAPE
//   shape-lines   what a line says: isExampleLine, named, classify, conceptOfName, conceptOfType
//   shape-hits    the literals one line holds for one concept
//   shape-lists   a hand-listed set, one line per instance
//   findInstanceLiterals(text, file, shape, { only }) -> [{ line, text, concept, instance, why }]
//     only: 'example' (just a seen in / example line excuses), 'brief' (that, or a declared constant read by name)
import { extname } from 'node:path';
import { escapeRegExp } from './glob.mts';
import { shortHash } from './hash.mts';
import { languageOf } from './languages.mts';
import { toJson } from './json.mts';
import { logRefusal } from './hook-log.mts';
import { matchesAny } from './glob.mts';
import { readLayout } from './layout.mts';
import { blankCites, isValueEncoding } from './shape-cites.mts';
import { blankLabelLists, blankPaths } from './shape-prose.mts';
import { handLists } from './shape-lists.mts';
import type { InstanceFinding } from './shape-lists.mts';
import { aliasesOf, classify, conceptOfExpr } from './shape-lines.mts';
import { lineHits } from './shape-hits.mts';
import { editWindow } from './edit-window.mts';
import { SHAPE_FILE } from './shape-model.mts';
import type { LoadedShape } from './shape-model.mts';

export * from './shape-model.mts';
export * from './shape-lines.mts';
export type { InstanceFinding } from './shape-lists.mts';
export type { LineHit } from './shape-hits.mts';

export const ASK = 'example, rule, or constant?';
const HINT = '(an example goes on a "seen in:" line; a rule is a selector in design/shape.json; a constant is a named row there; the word in another sense (the "CPU part" of a board) is a phrase in the "senses" of that concept there; a machine, format or type name before the word goes in its top-level "types")';

export const isExcluded = (rel: string, shape: Pick<LoadedShape, 'exclude'> | null | undefined): boolean => rel === SHAPE_FILE || matchesAny(rel, shape?.exclude ?? []);
/** A data table, where the law puts instance literals (instances-by-index-identities-by-id): a .csv or .tsv anywhere, the frozen
 *  instance-id lock the same rule asks for (instance-ids.lock, *.lock.json; KWB-421), or a file in
 *  the layout's data folder. Three refusals of a parameter table's choice list and two of a generated table were wrong (KWB-271). */
export function isDataTable(rel: string, root: string): boolean {
  if (/\.(?:csv|tsv|lock|lock\.json)$/i.test(rel)) return true;
  const data = readLayout(root).folders?.['data']?.path;
  return Boolean(data) && (rel === data || rel.startsWith(`${String(data)}/`));
}

export const isTestFile = (rel: string): boolean => /(^|\/)(test|tests|probes)\//.test(rel) || /test|_probe/i.test(rel.split('/').pop() ?? '');

export type FindMode = 'example' | 'brief' | null;

// A declared sense is "<word> <number> <name>" ("LFO 1 Rate"): two of them said with one shared name ("LFO 1 and LFO 2 Rate") are
// both senses, blanked the same way, when the first spelled out whole is a sense too (KWB-362, vsynthgt KF-962)
const SENSE = /^(\S+)\s+(\d+)\s+(.+)$/;
function blankSenseCoordinations(body: string, quotes: readonly string[]): string {
  const senses = new Set(quotes.map((q) => q.toLowerCase()));
  let out = body;
  for (const q of quotes) {
    const [, word = '', n = '', name = ''] = SENSE.exec(q) ?? [];
    if (!word) continue;
    const pair = new RegExp(`\\b${escapeRegExp(word)}\\s+(\\d+)\\s+(?:and|or|&|,)\\s+${escapeRegExp(word)}\\s+${n}\\s+${escapeRegExp(name)}`, 'gi');
    out = out.replace(pair, (m, first: string) => (senses.has(`${word} ${first} ${name}`.toLowerCase()) ? ' '.repeat(m.length) : m));
  }
  return out;
}

export function findInstanceLiterals(text: string | null | undefined, file: string | null | undefined, shape: LoadedShape | null | undefined, { only = null }: { only?: FindMode } = {}): InstanceFinding[] {
  if (!shape || !text) return [];
  const concepts = Object.values(shape.concepts).filter((c) => c.shape === 'many' || (c.shape === 'one' && c.id));
  // in a brief, and in any prose (a file of no language: build.md, a log, a page), a path names a file (KWB-117, KWB-334)
  const prose = !languageOf(extname(file ?? ''));
  let body = only === 'brief' || prose ? blankPaths(text) : text;
  if (prose) body = body.replace(/\{#[\w.:-]+\}/g, (a) => ' '.repeat(a.length)); // an anchor is an id made from its heading (KWB-341)
  if (/\.json$/i.test(file ?? '')) body = blankLabelLists(body); // a spec's labels are a choice's words (KWB-313)
  // a sense is blanked whatever its case: a screen draws "Program change", a manual "PROGRAM CHANGE" (supernova2_monitor W2.4, KWB-next)
  for (const c of concepts) body = blankSenseCoordinations(body, c.quotes);   // before each sense alone, which would cut the pair
  for (const c of concepts) for (const q of c.quotes) if (q) body = body.replace(new RegExp(escapeRegExp(q), 'gi'), (m) => ' '.repeat(m.length));
  body = blankCites(body, file);   // a quoted refusal, a manual's words, a command's argument (KWB-490)
  const lines = body.split('\n').map((l) => (isValueEncoding(l, file) ? ' '.repeat(l.length) : l));   // a register's value encoding (KWB-490)
  const shown = text.split('\n');
  const aliases = aliasesOf(body, shape);
  const out: InstanceFinding[] = [];
  const seen = new Set<string>();
  let inSwitch: string | null = null;
  lines.forEach((line, i) => {
    const sw = line.match(/\bswitch\s*\(([^)]*)\)/);
    if (sw) inSwitch = conceptOfExpr((sw[1] ?? '').trim(), shape, aliases);
    for (const c of concepts) {
      const cls = classify(line, c, shape);
      // only 'brief': an example or a declared constant read by name excuses it (the number rule's third form), a selector does not
      if (cls === 'example' || (cls === 'constant' && only === 'brief') || (cls && only !== 'example' && only !== 'brief')) continue;
      const once = new Set<string>();
      for (const h of lineHits(line, c, shape, aliases, inSwitch, file)) {
        if (once.has(h.instance)) continue;
        once.add(h.instance);
        seen.add(`${i}|${c.name}`);
        out.push({ line: i + 1, text: (shown[i] ?? '').trim(), concept: c.name, instance: h.instance, why: h.why, ...(h.call === undefined ? {} : { call: h.call }) });
      }
    }
  });
  for (const c of concepts) handLists(lines, c, out, seen);
  return out.sort((a, b) => a.line - b.line);
}

/** What a finding is keyed by when two texts are compared: what it names, not the line it is on. */
interface Keyed { concept: string; instance: string; why: string }

// The findings an edit adds: those in the text after it, beyond the same findings already in the text before it.
// Keyed by what a finding names, not its line's text: an edited or moved line adds nothing; one more copy does (KWB-23).
// The finder's answer per manifest, file and text: a log appended to after every step is judged before and after each write, and the
// one write's "after" is the next write's "before" (the resident runner keeps this module; 41 to 92 ms a write on a 25 KB log, KWB-next).
const found = new Map<string, InstanceFinding[]>();
const manifestKeys = new WeakMap<object, string>();
const MEMO = 64;

/** findInstanceLiterals, answered once per manifest, file and text. */
export function findInstanceLiteralsCached(text: string | null | undefined, file: string | null | undefined, shape: LoadedShape | null | undefined): InstanceFinding[] {
  if (!shape || !text) return findInstanceLiterals(text, file, shape);
  let manifest = manifestKeys.get(shape);
  if (manifest === undefined) { manifest = shortHash(toJson(shape.json ?? shape.concepts)); manifestKeys.set(shape, manifest); }
  const key = `${manifest}\n${file ?? ''}\n${shortHash(text)}`;
  const hit = found.get(key);
  if (hit) return hit;
  const answer = findInstanceLiterals(text, file, shape);
  if (found.size >= MEMO) found.delete(found.keys().next().value ?? '');
  found.set(key, answer);
  return answer;
}

/** How many of the old text's last lines judge an append in a window: a run of hand-listed lines never spans more. */
export function addedFindings<F extends Keyed>(before: string | null | undefined, after: string | null | undefined, find: (text: string) => F[], { window = false }: { window?: boolean } = {}): F[] {
  const tail = window && before && after ? editWindow(before, after) : null;
  if (tail) {
    const shift = (f: F): F => ('line' in f && typeof f.line === 'number' ? { ...f, line: f.line + tail.offset } : f);
    return addedFindings(tail.before, tail.after, find).map(shift);
  }
  const key = (f: Keyed): string => `${f.concept}|${f.instance}|${f.why}`;
  const had = new Map<string, number>();
  for (const f of find(before ?? '')) had.set(key(f), (had.get(key(f)) ?? 0) + 1);
  return find(after ?? '').filter((f) => { const n = had.get(key(f)) ?? 0; if (n > 0) { had.set(key(f), n - 1); return false; } return true; });
}

/** A finding as a refusal line. `kind` is set by shape-code's findings, whose `why` is the whole message. */
export interface FormattedFinding { line: number; text: string; concept: string; instance: string; why: string; kind?: string }

export function formatFinding(f: FormattedFinding, file: string): string {
  const tail = f.kind ? f.why : `names ${f.concept} instance ${f.instance} — ${ASK} ${HINT}\n      ${f.why}`;
  return `${file}:${f.line}: "${f.text.length > 140 ? `${f.text.slice(0, 137)}...` : f.text}" ${tail}`;
}

/** The manifest row named for a refusal or a brief: its name and its shape, never the row itself (KWB-336: a refusal printed the
 *  rows' counts and sources, so an agent kept from them, a blind pass, read them in the kit's own message). */
export function quoteRow(name: string, shape: LoadedShape | null | undefined): string {
  const c = shape?.concepts?.[name];
  return c ? `${SHAPE_FILE} "${name}" (${c.shape}; its generator, selectors and constants are in the row)` : `${SHAPE_FILE} has no row "${name}"`;
}

export { logRefusal };
