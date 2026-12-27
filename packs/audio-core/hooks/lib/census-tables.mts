// The edit layer's census and pages files, read as the design-the-edit-layer skill defines them (KWB-522).
//   docs/editor/census.md   a markdown table, one row a control: | name | section | kind | range | source |
//   docs/editor/pages.md    a markdown table, one row a page:    | page | controls |   (controls: names split by ";" or ",", or
//                           "Section > Name" where two sections share a name)
// A cell is its text with bold, backticks and extra spaces dropped. Pure functions: the hook reads the files.

export interface CensusRow { name: string; section: string; kind: string; range: string; source: string; line: number }
export interface PageRow { page: string; entries: string[]; line: number }
export interface Read<T> { rows: T[]; problem: string | null }

const cell = (text: string): string => text.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim();

/** The pipe tables of a markdown text: each is its rows of cells, with the line each started on. Separator rows are dropped. */
export function tablesOf(text: string): { cells: string[]; line: number }[][] {
  const tables: { cells: string[]; line: number }[][] = [];
  let open: { cells: string[]; line: number }[] | null = null;
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line.startsWith('|')) { open = null; return; }
    if (!open) { open = []; tables.push(open); }
    if (/^\|[\s:|-]+\|?$/.test(line)) return;
    const inner = line.replace(/^\|/, '').replace(/\|$/, '');
    open.push({ cells: inner.split(/(?<!\\)\|/).map((c) => cell(c.replace(/\\\|/g, '|'))), line: i + 1 });
  });
  return tables;
}

/** The tables whose header row holds every wanted column (matched by the start of the header cell), as column index maps. */
function withColumns(text: string, wanted: readonly string[]): { index: number[]; rows: { cells: string[]; line: number }[] }[] {
  const found: { index: number[]; rows: { cells: string[]; line: number }[] }[] = [];
  for (const table of tablesOf(text)) {
    const head = table[0]?.cells.map((c) => c.toLowerCase()) ?? [];
    const index = wanted.map((w) => head.findIndex((h) => h === w || h.startsWith(w)));
    if (index.every((i) => i >= 0)) found.push({ index, rows: table.slice(1) });
  }
  return found;
}

export const CENSUS_HEADER = '| name | section | kind | range | source |';
export const PAGES_HEADER = '| page | controls |';

/** The census's rows. A text with no table of the five columns is a problem, as is a table with no row. */
export function censusOf(text: string): Read<CensusRow> {
  const tables = withColumns(text, ['name', 'section', 'kind', 'range', 'source']);
  if (!tables.length) return { rows: [], problem: `no table with the columns ${CENSUS_HEADER}` };
  const rows = tables.flatMap((t) => t.rows.map((r): CensusRow => {
    const [name = '', section = '', kind = '', range = '', source = ''] = t.index.map((i) => r.cells[i] ?? '');
    return { name, section, kind, range, source, line: r.line };
  }));
  return rows.length ? { rows, problem: null } : { rows, problem: 'the census table has no row' };
}

/** The pages' rows: one per row of a table with the columns `page` and `controls`. */
export function pagesOf(text: string): Read<PageRow> {
  const tables = withColumns(text, ['page', 'control']);
  if (!tables.length) return { rows: [], problem: `no table with the columns ${PAGES_HEADER}` };
  const rows = tables.flatMap((t) => t.rows.map((r): PageRow => {
    const [page = '', list = ''] = t.index.map((i) => r.cells[i] ?? '');
    const parts = list.includes(';') ? list.split(';') : list.split(',');
    return { page, entries: parts.map((p) => p.trim()).filter(Boolean), line: r.line };
  }));
  return rows.length ? { rows, problem: null } : { rows, problem: 'the pages table has no row' };
}

// A source is a tag with where to look: a manual or service-manual page, a firmware address, or the rule's other tags with their locator.
// [EAR], [ASSUMED], [EMU], [COR] and [MEAS] say how sure a number is, not where the manual prints a control, so they are no source here.
const PAGE = /\bpp?\.?\s*\d|\bpages?\s+\d/i;
const TAG = /\[(MAN|SVC|FW|DATA|DS|SCH|PUB|MIDI|HW|REF|DER|PHOTO|DS-REF|REPAIR)\b([^\]]*)\]/gi;

/** Why a source cell names no source, or null. */
export function sourceFault(source: string): string | null {
  if (!source || /^[-\u2013\u2014?]+$|^(?:tbd|todo|n\/a|none)$/i.test(source)) return 'no source';
  const tags = [...source.matchAll(TAG)];
  if (!tags.length) return `"${source}" is no source tag (a manual or Data List page like [MAN p.40], a firmware address like [FW 0x1A2B], or the every-law-has-a-source tags with where to look)`;
  const ok = tags.some(([, tag = '', rest = '']) => {
    const kind = tag.toUpperCase();
    if (kind === 'MAN' || kind === 'SVC') return PAGE.test(rest);
    if (kind === 'FW') return /\b0x[0-9a-f]+/i.test(rest);
    return rest.trim().length > 0;
  });
  return ok ? null : `"${source}" names no page or address (a [MAN] or [SVC] tag needs a page, [FW] an 0x address, the others where to look)`;
}
