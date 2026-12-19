// bug-text: the plain scored text match under the bug index (KWB-448, KWB-449): tokens, IDF weights and a BM25 score, no model and no
// network. Vector search is not used: the logs are short, repeat their own words (a hook's name, a file, a tool) and are matched on
// those; a plain match shows which words it matched on, and an embedding would need a model and a network call the hooks may not make.
//   tokensOf(text) -> the words of a text, split at marks and camelCase, stop words and numbers out, crudely stemmed
//   namesOf(text)  -> what an entry names: backticked words, paths, file names
//   corpusOf(docs) -> { score(queryTokens, docIndex), salient(queryTokens), noise() }  over documents (token strings)
// The score of a query against a document is BM25 over the query's most salient tokens, divided by the most a document holding all of
// them could score, so it runs from 0 to 1 (1: every word held, once or more, in a document of average length) whether the query is a whole entry or a task of a few words.
const STOP: ReadonlySet<string> = new Set(`the and for with that this from have has had was were are not but its into when then than they them their there here what which who whom
  will would should could can may might must also only just like more most some any all each every other such very been being does did done doing out off over under again once
  how why where while about after before because between both during through until against above below same own too both our you your she him her his hers one two three first
  new old now still get got make made need needs used use using say said says see seen run runs ran way ways per via yet nor off set sets put puts take takes took
  found fixed fix closed open gap deferred logged log entry entries cause causes the lead user agent agents session
  of to in is it on at an as by or no if so we be do up me my he us am go est edt cet cest pst utc project projects`.split(/\s+/));
/** A word without its plural or its tense: files and file, followed and follow, one stem. Crude on purpose: both sides of a match pass through it. */
export const stem = (w: string): string => w.replace(/ies$/, 'y').replace(/(sses|xes|zes|ches|shes)$/, (m) => m.slice(0, -2)).replace(/(?<![s])s$/, '').replace(/(?:ing|ed)$/, '');

/** The tokens of a text, in order, repeats kept. */
export function tokensOf(text: string): string[] {
  const words = text.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().match(/[a-z][a-z0-9]*|[0-9]+[a-z][a-z0-9]*/g) ?? [];
  return words.map((w) => (STOP.has(w) ? '' : w.length > 4 ? stem(w) : w)).filter((w) => w.length >= 2 && !STOP.has(w));
}

/** What an entry names: backticked words, paths and file names, each once. */
export function namesOf(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(/`([^`\n]{2,60})`/g)) found.add((m[1] ?? '').trim());
  for (const m of text.matchAll(/[\w.-]+\/[\w./-]+|[\w-]+\.(?:mjs|mts|ts|py|cpp|h|json|md|sh|go|rs)\b/g)) found.add(m[0]);
  return [...found].filter((n) => /[A-Za-z]/.test(n)).sort();
}

const K1 = 1.2;
const B = 0.4;   // length counts less than for web pages: a long entry that tells the same fault in more words is still the fault
export const SALIENT = 24;   // a query is cut to its most telling tokens, so a whole entry and a task of a few words stand on one footing

/** A document set made ready for scoring. */
export interface Corpus {
  size: number;
  /** The query's tokens, rarest first (a word no entry holds counts as the rarest: a query of unknown words matches nothing), at most SALIENT, each once. */
  salient(tokens: readonly string[]): string[];
  /** The score of a query (already salient) against document `i`, 0 to about 1. */
  score(query: readonly string[], i: number): number;
}

export function corpusOf(docs: readonly (readonly string[])[]): Corpus {
  const df = new Map<string, number>();
  const tfs = docs.map((d) => { const m = new Map<string, number>(); for (const t of d) m.set(t, (m.get(t) ?? 0) + 1); return m; });
  for (const m of tfs) for (const t of m.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const n = docs.length;
  const avg = docs.reduce((a, d) => a + d.length, 0) / Math.max(1, n);
  const idf = (t: string): number => Math.log(1 + (n - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5));
  const salient = (tokens: readonly string[]): string[] => [...new Set(tokens)].sort((a, b) => idf(b) - idf(a) || (a < b ? -1 : 1)).slice(0, SALIENT);
  const score = (query: readonly string[], i: number): number => {
    const tf = tfs[i];
    const len = docs[i]?.length ?? 0;
    if (!tf || !query.length) return 0;
    let got = 0;
    let best = 0;
    for (const t of query) {
      const w = idf(t);
      best += w;   // what a document of average length holding the word once scores for it
      const f = tf.get(t);
      if (f) got += w * (f * (K1 + 1)) / (f + K1 * (1 - B + B * len / avg));
    }
    return best ? Math.min(1, got / best) : 0;
  };
  return { size: n, salient, score };
}

/** Under this many entries a measured floor means nothing (a random pair is a real pair), and the minimum threshold stands. */
export const MIN_CORPUS = 300;

/** The scores of random pairs, a seeded walk so the same corpus always gives the same floor: each pair is an entry as the query
 *  (its salient tokens) against another entry, and the first 8 salient tokens of an entry as a short task against another. */
export function noiseOf(docs: readonly (readonly string[])[], pairs = 3000): { p50: number; p99: number; p999: number; max: number; pairs: number } {
  const c = corpusOf(docs);
  if (docs.length < MIN_CORPUS) return { p50: 0, p99: 0, p999: 0, max: 0, pairs: 0 };
  let seed = 2463534242;
  const next = (): number => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
  const scores: number[] = [];
  for (let k = 0; k < pairs; k += 1) {
    const a = Math.floor(next() * docs.length);
    let b = Math.floor(next() * docs.length);
    if (b === a) b = (b + 1) % docs.length;
    const q = c.salient(docs[a] ?? []);
    scores.push(c.score(k % 2 ? q.slice(0, 8) : q, b));
  }
  scores.sort((x, y) => x - y);
  const at = (p: number): number => scores[Math.min(scores.length - 1, Math.floor(p * scores.length))] ?? 0;
  return { p50: at(0.5), p99: at(0.99), p999: at(0.999), max: scores[scores.length - 1] ?? 0, pairs: scores.length };
}

/** The score from which a match is told: past the random pairs' 99.9th percentile with a margin, and never under MIN_THRESHOLD. */
export const MIN_THRESHOLD = 0.45;
export const MARGIN = 0.1;
export const thresholdOf = (noise: { p999: number }): number => Math.max(MIN_THRESHOLD, Math.round((noise.p999 + MARGIN) * 100) / 100);
