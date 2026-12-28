// census-first's judgment, as data in and faults out (KWB-522): the census, the pages and the prompt's text in, one line a fault out.
//   1. a census with a row for every control, each row with a source (census-tables.mts);
//   2. every label the prompt prints in double quotes is a census name, a section, a value of a census range, a page name,
//      a house label or a declared exception;
//   3. every census row is on exactly one page, and every page entry is a census row.
import { makerFault } from './maker-names.mts';
import type { MakerGuard } from './maker-names.mts';
import { censusOf, pagesOf, sourceFault } from './census-tables.mts';
import type { CensusRow } from './census-tables.mts';

/** The house header's own labels (the-header-is-the-same-on-every-page, main-volume-knob): printed on every page, so no census row of a sound page holds them. */
export const HOUSE_LABELS: readonly string[] = ['VOLUME', 'MAIN VOLUME', 'OCTAVE', 'FAV', 'SAVE', 'EDIT', 'PANEL', 'SETTINGS'];
const MAKER_MARK = /^by\s+\S/i;
const VALUE = /^[-+]?\d[\d.,:/\s]*\s*(?:%|db|hz|khz|ms|s|bpm|ct|st|oct|\u00b0)?$/i;
const MAX_LABEL = 60;
const MAX_NAMED = 12;

export const norm = (text: string): string => text.replace(/\s+/g, ' ').trim().toLowerCase();
const named = (items: readonly string[]): string => {
  const shown = items.slice(0, MAX_NAMED).map((i) => `"${i}"`).join(', ');
  return items.length > MAX_NAMED ? `${shown} and ${items.length - MAX_NAMED} more` : shown;
};

/** The exceptions a prompt declares: `<!-- census-exempt: "PRODUCT NAME", "display text" -->`, quoted items or comma-separated words. */
export function declaredExempt(prompt: string): string[] {
  const out: string[] = [];
  for (const m of prompt.matchAll(/<!--\s*census-exempt:([\s\S]*?)-->/gi)) {
    const body = m[1] ?? '';
    const quoted = [...body.matchAll(/["\u201c]([^"\u201d]+)["\u201d]/g)].map((q) => q[1] ?? '');
    out.push(...(quoted.length ? quoted : body.split(',')).map((s) => s.trim()).filter(Boolean));
  }
  return out;
}

/** The text a prompt prints in double quotes, with its line. Left out: HTML comments, blockquote notes (the user's words and the
 *  superseded versions' notes), headings, and anything over MAX_LABEL characters (a sentence quoted, not a label). */
export function quotedLabels(prompt: string): { label: string; line: number }[] {
  const blanked = prompt.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' '));
  const out: { label: string; line: number }[] = [];
  blanked.split('\n').forEach((raw, i) => {
    if (/^\s*(?:>|#)/.test(raw)) return;
    for (const m of raw.matchAll(/"([^"\n]+)"|\u201c([^\u201d\n]+)\u201d/g)) {
      const label = (m[1] ?? m[2] ?? '').trim();
      if (label && label.length <= MAX_LABEL) out.push({ label, line: i + 1 });
    }
  });
  return out;
}

/** What a census row lets a prompt print: its name, its section, and each value its range lists ("SAW, SQR, TRI"). */
function printable(rows: readonly CensusRow[], pageNames: readonly string[], exempt: readonly string[]): Set<string> {
  const ok = new Set<string>([...HOUSE_LABELS, ...pageNames, ...exempt].map(norm));
  for (const r of rows) {
    ok.add(norm(r.name));
    ok.add(norm(r.section));
    for (const v of r.range.split(/[,;/|]/)) if (v.trim()) ok.add(norm(v));
  }
  return ok;
}

const rowId = (r: CensusRow): string => `${r.section} > ${r.name}`;

/** Every fault of the census, as lines to show. */
export function censusFaults(rows: readonly CensusRow[]): string[] {
  const faults: string[] = [];
  const bare = rows.filter((r) => !r.name || !r.section);
  if (bare.length) faults.push(`census row${bare.length > 1 ? 's' : ''} without a name or a section (line ${bare.map((r) => r.line).join(', ')})`);
  const sourceless = rows.filter((r) => r.name && sourceFault(r.source) !== null);
  if (sourceless.length) faults.push(`census rows with no source (${sourceless.length}): ${named(sourceless.map((r) => `${r.name} [${sourceFault(r.source)}]`))}`);
  const seen = new Map<string, number>();
  for (const r of rows) seen.set(norm(rowId(r)), (seen.get(norm(rowId(r))) ?? 0) + 1);
  const twice = rows.filter((r, i) => (seen.get(norm(rowId(r))) ?? 0) > 1 && rows.findIndex((o) => norm(rowId(o)) === norm(rowId(r))) === i);
  if (twice.length) faults.push(`census rows listed twice (a control appears once): ${named(twice.map(rowId))}`);
  return faults;
}

/** Every fault of the pages against the census. A page entry is a name, or `Section > Name` where two sections share the name. */
export function pageFaults(rows: readonly CensusRow[], pagesText: string): string[] {
  const read = pagesOf(pagesText);
  if (read.problem) return [`docs/editor/pages.md: ${read.problem}`];
  const placed = new Map<number, string[]>();
  const unknown: string[] = [];
  const ambiguous: string[] = [];
  const shared = new Set<number>();
  for (const page of read.rows) {
    for (const entry of page.entries) {
      const [sec, ...rest] = entry.split('>');
      const qualified = rest.length > 0;
      const want = norm(qualified ? rest.join('>') : entry);
      const hits = rows.map((r, i) => ({ r, i })).filter(({ r }) => norm(r.name) === want && (!qualified || norm(r.section) === norm(sec ?? '')));
      if (!hits.length) unknown.push(`${entry} (page ${page.page})`);
      else if (hits.length > 1 && !qualified) { ambiguous.push(`${entry} (page ${page.page})`); for (const { i } of hits) shared.add(i); }
      else for (const { i } of hits) placed.set(i, [...(placed.get(i) ?? []), page.page]);
    }
  }
  const faults: string[] = [];
  const none = rows.filter((_, i) => !placed.has(i) && !shared.has(i));
  if (none.length) faults.push(`census rows on no page (${none.length}): ${named(none.map(rowId))}`);
  const many = rows.flatMap((r, i) => ((placed.get(i)?.length ?? 0) > 1 ? [`${rowId(r)} (${placed.get(i)?.join(' and ')})`] : []));
  if (many.length) faults.push(`census rows on more than one page (${many.length}): ${named(many)}`);
  if (ambiguous.length) faults.push(`page entries naming a control two sections share, written without its section (use "Section > Name"): ${named(ambiguous)}`);
  if (unknown.length) faults.push(`page entries that are no census row: ${named(unknown)}`);
  return faults;
}

/** Every fault of a prompt against the census and the pages: the invented labels. `exempt` is the project's declared list. */
export function labelFaults(rows: readonly CensusRow[], pagesText: string, prompt: string, exempt: readonly string[]): string[] {
  const pageNames = pagesOf(pagesText).rows.map((p) => p.page);
  const ok = printable(rows, pageNames, [...exempt, ...declaredExempt(prompt)]);
  const invented = [...new Set(quotedLabels(prompt)
    .filter(({ label }) => !ok.has(norm(label)) && !MAKER_MARK.test(label) && !VALUE.test(label))
    .map(({ label, line }) => `${label} (line ${line})`))];
  return invented.length ? [`labels in the prompt that are no census row, section, page or declared exception (${invented.length}): ${named(invented)}`] : [];
}

/** All faults, in the order the skill's steps run: census read, census rows, pages, labels. */
export function faultsOf(censusText: string, pagesText: string | null, prompt: string | null, exempt: readonly string[], makers?: MakerGuard): string[] {
  const census = censusOf(censusText);
  if (census.problem) return [`docs/editor/census.md: ${census.problem}`];
  const faults = censusFaults(census.rows);
  faults.push(...(pagesText === null ? ['docs/editor/pages.md is missing: every census row goes on exactly one page (design-the-edit-layer step 3)'] : pageFaults(census.rows, pagesText)));
  if (prompt !== null) faults.push(...labelFaults(census.rows, pagesText ?? '', prompt, exempt));
  const maker = prompt === null ? null : makerFault(prompt, makers);
  if (maker) faults.push(maker);
  return faults;
}
