// The mock-up studio's data model (KWB-525): a synth project's own files read into pages, sections and controls.
//   census   docs/editor/census.md: the pipe tables of design-the-edit-layer (| name | section | kind | range | source |), with the
//            optional columns label, start (or default, init), param (or mapped, id); a table under a `### NAME` heading is that
//            table's (a mode: VOICE, PERFORM; HEADER is the frame every page carries).
//   pages    docs/editor/pages.md: | page | controls |, the controls a name, `Section > Name`, or a cell `Section: a; b; c`.
//   shape    design/shape.json: a many concept's count, given to a section whose name holds one of its words.
//   params   data/params.csv: a control is mapped when a row's name is the control's name (its block the section, when two match).
// Pure functions on texts; loadModel reads the files.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tablesOf } from '../../hooks/lib/census-tables.mts';

export interface Instances { concept: string; count: number }
export interface Control {
  key: string; table: string; section: string; name: string; label: string; kind: string; range: string;
  start: string | null; source: string; mapped: boolean | null;
}
export interface Section { name: string; controls: Control[]; instances: Instances | null }
export interface PageModel { name: string; mode: string | null; tab: string; sections: Section[]; controls: number }
export interface Model { tables: string[]; rows: Control[]; pages: PageModel[]; header: Control[]; unknown: { page: string; entry: string }[]; unplaced: Control[] }
export interface ModelInput { census: string; pages: string | null; shape: string | null; params: string | null }

export const norm = (text: string): string => text.replace(/\|/g, '/').replace(/\s+/g, ' ').trim().toLowerCase();
const HEADER = 'header';
const COLUMNS = { name: ['name'], section: ['section'], kind: ['kind'], range: ['range'], source: ['source'], label: ['label'], start: ['start', 'default', 'init'], param: ['param', 'mapped', 'id'] } as const;
type Column = keyof typeof COLUMNS;

/** The heading each line of the text sits under (`### VOICE {#id}` gives VOICE), by line number from 1. */
function headings(text: string): string[] {
  let current = '';
  return ['', ...text.split('\n').map((line) => {
    const h = /^#{2,4}\s+(.+?)\s*(?:\{#[^}]*\})?\s*$/.exec(line);
    if (h) current = (h[1] ?? '').trim();
    return current;
  })];
}

/** Every census row, with its table (the heading over its pipe table), its label (the name where no label column), start and param. */
export function readCensus(text: string): (Control & { param: string })[] {
  const under = headings(text);
  const out: (Control & { param: string })[] = [];
  for (const table of tablesOf(text)) {
    const head = table[0]?.cells.map((c) => c.toLowerCase()) ?? [];
    const at = (c: Column): number => head.findIndex((h) => COLUMNS[c].some((w) => h === w || h.startsWith(w)));
    if (['name', 'section', 'kind', 'range', 'source'].some((c) => at(c as Column) < 0)) continue;
    const tableName = under[table[0]?.line ?? 0] ?? '';
    for (const r of table.slice(1)) {
      const get = (c: Column): string => (at(c) >= 0 ? r.cells[at(c)] ?? '' : '');
      const name = get('name');
      if (!name) continue;
      out.push({
        key: `${tableName}::${get('section')}::${name}`, table: tableName, section: get('section'), name, label: get('label') || name,
        kind: get('kind'), range: get('range'), start: get('start') || null, source: get('source'), mapped: null, param: get('param'),
      });
    }
  }
  return out;
}

/** The page map's entries in order: page, the section a `Section: a; b` cell scopes, and each entry's text. */
export function readPages(text: string): { page: string; scope: string | null; entries: string[] }[] {
  const out: { page: string; scope: string | null; entries: string[] }[] = [];
  for (const table of tablesOf(text)) {
    const head = table[0]?.cells.map((c) => c.toLowerCase()) ?? [];
    const pi = head.findIndex((h) => h === 'page');
    const ci = head.findIndex((h) => h.startsWith('control'));
    if (pi < 0 || ci < 0) continue;
    for (const r of table.slice(1)) {
      const cell = r.cells[ci] ?? '';
      const scoped = /^([^:>;]+?):\s+(.*)$/.exec(cell);
      const list = scoped ? scoped[2] ?? '' : cell;
      const parts = list.includes(';') ? list.split(';') : list.split(',');
      out.push({ page: r.cells[pi] ?? '', scope: scoped ? (scoped[1] ?? '').trim() : null, entries: parts.map((p) => p.trim()).filter(Boolean) });
    }
  }
  return out;
}

/** The many concepts of a shape.json, each with its count and the words that name it. */
function conceptsOf(shape: string | null): { concept: string; count: number; words: string[] }[] {
  if (!shape) return [];
  try {
    const parsed = JSON.parse(shape) as { concepts?: Record<string, { shape?: string; count?: number; words?: string[] }> };
    return Object.entries(parsed.concepts ?? {}).flatMap(([concept, c]) =>
      c.shape === 'many' && typeof c.count === 'number' ? [{ concept, count: c.count, words: [concept, ...(c.words ?? [])] }] : []);
  } catch { return []; }
}

/** The params file's rows as name and block, or null when there is none. */
function paramsOf(csv: string | null): { id: string; name: string; block: string }[] | null {
  if (!csv) return null;
  const [head = '', ...lines] = csv.split('\n').filter((l) => l.trim());
  const cols = head.split(',').map((c) => c.trim().toLowerCase());
  const at = (c: string): number => cols.indexOf(c);
  return lines.map((l) => {
    const cells = l.split(',');
    return { id: cells[at('id')] ?? '', name: cells[at('name')] ?? '', block: cells[at('block')] ?? '' };
  });
}

function mappedOf(c: Control & { param: string }, params: { id: string; name: string; block: string }[] | null): boolean | null {
  if (params === null) return c.param ? !/^(no|-|none|false)$/i.test(c.param) : null;
  if (c.param) return params.some((p) => p.id === c.param);
  return params.some((p) => norm(p.name) === norm(c.name));
}

/** The table a page belongs to: the longest table name the page's name starts with. */
function modeOf(page: string, tables: readonly string[]): string | null {
  const hits = tables.filter((t) => t && (norm(page) === norm(t) || norm(page).startsWith(`${norm(t)} `)));
  return hits.sort((a, b) => b.length - a.length)[0] ?? null;
}

/** The model: every page's sections and controls, the header, what the map names that the census lacks, what no page holds. */
export function buildModel(input: ModelInput): Model {
  const params = paramsOf(input.params);
  const rows = readCensus(input.census).map((r) => ({ ...r, mapped: mappedOf(r, params) }));
  const tables = [...new Set(rows.map((r) => r.table))];
  const concepts = conceptsOf(input.shape);
  const pages = new Map<string, PageModel>();
  const header: Control[] = [];
  const unknown: { page: string; entry: string }[] = [];
  const placed = new Set<string>();
  for (const line of input.pages ? readPages(input.pages) : []) {
    const mode = modeOf(line.page, tables);
    const pool = mode ? rows.filter((r) => r.table === mode) : rows;
    const isFrame = norm(line.page) === HEADER;
    const page = isFrame ? null : pages.get(line.page) ?? { name: line.page, mode, tab: mode ? line.page.slice(mode.length).trim() || line.page : line.page, sections: [], controls: 0 };
    if (page) pages.set(line.page, page);
    for (const entry of line.entries) {
      const [sec, ...rest] = entry.split('>');
      const section = rest.length ? (sec ?? '').trim() : line.scope;
      const name = rest.length ? rest.join('>').trim() : entry;
      const find = (from: readonly Control[]): Control[] => from.filter((r) => norm(r.name) === norm(name) && (section === null || norm(r.section) === norm(section)));
      const hits = find(pool).length ? find(pool) : find(rows);
      const hit = hits.length === 1 ? hits[0] : undefined;
      if (!hit) { unknown.push({ page: line.page, entry: section ? `${section} > ${name}` : name }); continue; }
      placed.add(hit.key);
      if (!page) { header.push(hit); continue; }
      let s = page.sections.find((x) => x.name === hit.section);
      if (!s) {
        const word = (w: string): boolean => new RegExp(`(^|[^a-z])${w.toLowerCase()}s?([^a-z]|$)`).test(hit.section.toLowerCase());
        const c = concepts.find((k) => k.words.some(word));
        s = { name: hit.section, controls: [], instances: c ? { concept: c.concept, count: c.count } : null };
        page.sections.push(s);
      }
      s.controls.push(hit);
      page.controls += 1;
    }
  }
  const clean = (r: Control & { param?: string }): Control => { const { param: _p, ...c } = r; return c; };
  return {
    tables, rows: rows.map(clean), pages: [...pages.values()], header: header.map(clean), unknown,
    unplaced: rows.filter((r) => !placed.has(r.key)).map(clean),
  };
}

/** A file's text, or null when it is not there (the libs stay on node's own modules: they run from the pack as from an install). */
export const readText = (file: string): string | null => (existsSync(file) ? readFileSync(file, 'utf8') : null);

/** Where a project keeps the files the model reads (layout.json "mockup" overrides each). */
export interface Places { census: string; pages: string; shape: string; params: string; state: string; images: string; prompts: string; check: string | null; exempt: string[]; maxLabel: number; off: string[] }
export const DEFAULT_PLACES: Places = {
  census: 'docs/editor/census.md', pages: 'docs/editor/pages.md', shape: 'design/shape.json', params: 'data/params.csv',
  state: 'docs/editor/mockup.json', images: 'design/reference/mockup', prompts: 'docs/editor/prompts/mockup', check: null, exempt: [], maxLabel: 14, off: [],
};

/** The model of the project at `root`, read from its files. */
export function loadModel(root: string, places: Places): Model {
  return buildModel({
    census: readText(join(root, places.census)) ?? '', pages: readText(join(root, places.pages)),
    shape: readText(join(root, places.shape)), params: readText(join(root, places.params)),
  });
}
