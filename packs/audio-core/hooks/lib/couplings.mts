// The coupling map: one row per stateful UI element, naming what it changes and what reads it, and the one reader of that map for
// the hook (coupling-gate) and the tool (coupling.mjs). It sits at layout.json "couplings", else design/couplings.json (KWB-572).
//   row: { element, kind, area, names?: [], code: [], source, params?: [], events: { "on-patch-load": "follows"|"keeps",
//          "on-edit"?, "on-open"? }, resets?: [edge], indexes?: [edge], shows?: [edge], none?: "why" }
//   edge: { target, source?, override?: "d-n" }   an edge always points downstream: the element -> what its change reaches
//     resets: it writes another value; indexes: it chooses another's list or range; shows: a display or lamp that reads it
//   map: { version: 1, charts?, census: "<file>"|"none: why", detect?: [{ kind, pattern }], couplings: [row],
//          candidates?: [{ from, to, by, kind? }], rejected?: [{ from, to, why }] }
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readText } from './files.mts';
import { isRecord, parseJson } from './json.mts';
import { readLayout } from './layout.mts';

export const KINDS: readonly string[] = ['select', 'lamp', 'screen', 'tab', 'switch', 'list', 'page', 'value'];
export const EDGE_KINDS = ['resets', 'indexes', 'shows'] as const;
export type EdgeKind = typeof EDGE_KINDS[number];
export const DEFAULT_MAP = 'design/couplings.json';

export interface Edge { target: string; source?: string; override?: string }
export interface Row {
  element: string; kind: string; area: string; names?: string[]; code: string[]; source: string; params?: string[];
  events?: { 'on-patch-load'?: string; 'on-edit'?: string; 'on-open'?: string };
  resets?: Edge[]; indexes?: Edge[]; shows?: Edge[]; none?: string;
}
export interface Candidate { from: string; to: string; by: string; kind?: string }
export interface Detect { kind: string; pattern: string }
export interface Couplings {
  version?: number; charts?: string; census?: string; detect?: Detect[]; couplings: Row[];
  candidates?: Candidate[]; rejected?: { from: string; to: string; why?: string }[];
}
export interface Link { from: string; to: string; kind: EdgeKind; override?: string | undefined }

export const mapPath = (root: string): string => {
  const set = readLayout(root)['couplings'];
  return typeof set === 'string' ? set : DEFAULT_MAP;
};

/** The map a text holds, or why it is none. */
export function parseMap(text: string | null, path: string): { map: Couplings | null; fault: string } {
  if (text === null) return { map: null, fault: `no coupling map at ${path}: build it with the trace-couplings skill` };
  const map = parseJson<unknown>(text);
  if (!isRecord(map) || !Array.isArray(map['couplings'])) return { map: null, fault: `${path} is not a coupling map (JSON with a "couplings" list)` };
  return { map: map as unknown as Couplings, fault: '' };
}
export const readMap = (root: string): { map: Couplings | null; fault: string } => parseMap(readText(join(root, mapPath(root))), mapPath(root));

export const linksOf = (map: Couplings): Link[] => map.couplings.flatMap((row) =>
  EDGE_KINDS.flatMap((kind) => (row[kind] ?? []).map((e): Link => ({ from: row.element, to: e.target, kind, override: e.override }))));

export const covered = (map: Couplings, from: string, to: string): boolean =>
  linksOf(map).some((l) => l.from === from && l.to === to) || (map.rejected ?? []).some((r) => r.from === from && r.to === to && !!r.why);

/** The row an element id, or a name the code calls it by, belongs to. */
export const findRow = (map: Couplings, name: string): Row | undefined =>
  map.couplings.find((r) => r.element === name) ?? map.couplings.find((r) => r.names?.includes(name));

/** Every link downstream of one element, nearest first: its blast radius. A loop is walked once. */
export function downstream(map: Couplings, start: string): Link[] {
  const all = linksOf(map);
  const seen = new Set([start]);
  const out: Link[] = [];
  for (const queue = [start]; queue.length;) {
    const from = queue.shift() ?? '';
    for (const link of all.filter((l) => l.from === from)) {
      out.push(link);
      if (!seen.has(link.to)) { seen.add(link.to); queue.push(link.to); }
    }
  }
  return out;
}

function rowFaults(row: Row, ids: ReadonlySet<string>, root: string): string[] {
  const at = `row "${row.element}"`;
  const links = EDGE_KINDS.flatMap((k) => row[k] ?? []);
  const load = row.events?.['on-patch-load'];
  return [
    !KINDS.includes(row.kind) && `${at}: kind "${row.kind}" is none of ${KINDS.join(', ')}`,
    !row.area && `${at}: no "area" (the page or part of the editor its chart is drawn under)`,
    !row.source?.trim() && `${at}: no "source" (a firmware address, the code, a census run)`,
    !row.code?.length && `${at}: no "code" (the files that draw or hold it)`,
    ...(row.code ?? []).filter((f) => !existsSync(join(root, f))).map((f) => `${at}: its code file ${f} is not there`),
    load !== 'follows' && load !== 'keeps' && `${at}: "events" must say "on-patch-load": "follows" or "keeps"`,
    !links.length && !row.none?.trim() && `${at}: names nothing it resets, indexes or shows, and gives no "none": "why"`,
    links.length > 0 && !!row.none && `${at}: says "none" and also names couplings`,
    ...links.filter((e) => !ids.has(e.target)).map((e) => `${at}: its target "${e.target}" has no row`),
    ...links.filter((e) => e.override !== undefined && !/^d-\d+$/.test(e.override)).map((e) => `${at}: override "${e.override}" is no decision (d-n)`),
  ].filter((f): f is string => typeof f === 'string');
}

/** Every fault of the map against the checkout at `root`. */
export function mapFaults(root: string, map: Couplings): string[] {
  const ids = new Set(map.couplings.map((r) => r.element));
  return [
    ...map.couplings.filter((r, i) => map.couplings.findIndex((o) => o.element === r.element) !== i).map((r) => `row "${r.element}" is there twice`),
    ...map.couplings.flatMap((r) => rowFaults(r, ids, root)),
    ...(map.candidates ?? []).filter((c) => !covered(map, c.from, c.to))
      .map((c) => `candidate ${c.from} -> ${c.to} (${c.by}) is not reviewed: add the coupling to the row, or to "rejected" with why`),
  ];
}

/** What a project's census gate writes: each element it moved through the real input, and every other element whose state changed. */
export interface Census { moves: { element: string; changed: string[] }[]; unmoved?: Record<string, string> }

/** Why the census does not agree with the map. The map names its file, or says why there is none. */
export function censusFaults(root: string, map: Couplings): string[] {
  const set = map.census ?? '';
  if (/^none: \S/.test(set)) return [];
  if (!set) return ['no "census" in the map: the file the census gate writes, or "none: why"'];
  const census = parseJson<Census>(readText(join(root, set)));
  if (!census || !Array.isArray(census.moves)) return [`the census ${set} is missing or is not { "moves": [{ "element", "changed": [] }] }: run the project's census gate`];
  const moved = new Set(census.moves.map((m) => findRow(map, m.element)?.element));
  return [
    ...map.couplings.filter((r) => !moved.has(r.element) && !census.unmoved?.[r.element]).map((r) => `the census never moved "${r.element}" and gives no reason in "unmoved"`),
    ...census.moves.flatMap((m) => [m.element, ...m.changed].filter((id) => !findRow(map, id)).map((id) => `the census saw "${id}", which has no row`)),
    ...census.moves.flatMap((m) => m.changed.map((to) => [findRow(map, m.element)?.element, findRow(map, to)?.element] as const))
      .filter((p): p is readonly [string, string] => !!p[0] && !!p[1] && p[0] !== p[1] && !covered(map, p[0], p[1]))
      .map(([from, to]) => `the census saw ${from} change ${to}, and the map does not say so`),
  ];
}
