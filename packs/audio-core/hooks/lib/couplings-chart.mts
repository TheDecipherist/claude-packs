// The coupling map drawn: one Mermaid chart per area and the trace of one element. Drawn from the map, never edited.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isDir, readText } from './files.mts';
import { downstream, linksOf } from './couplings.mts';
import type { Couplings, Link } from './couplings.mts';

export const GENERATED = '%% generated from the coupling map by coupling.mjs charts: never edit';
export const chartDir = (map: Couplings): string => (map.charts ?? 'docs/couplings').replace(/\/+$/, '');

const slug = (area: string): string => area.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '') || 'area';
const quoted = (text: string): string => `"${text.replace(/"/g, '#quot;')}"`;

function flowchart(map: Couplings, links: readonly Link[], ids: readonly string[], home?: string): string {
  const all = [...new Set([...ids, ...links.flatMap((l) => [l.from, l.to])])];
  const node = (id: string): string => `n${all.indexOf(id)}`;
  const lines = ['flowchart LR'];
  for (const id of all) {
    const row = map.couplings.find((r) => r.element === id);
    const away = home !== undefined && row?.area !== home;
    const label = quoted(`${away ? `${row?.area}: ` : ''}${id} (${row?.kind ?? 'no row'}, load ${row?.events?.['on-patch-load'] ?? '?'})`);
    lines.push(`  ${node(id)}${away ? `([${label}])` : `[${label}]`}`);
  }
  for (const l of links) lines.push(`  ${node(l.from)} -->|${quoted(l.override ? `${l.kind}, override ${l.override}` : l.kind)}| ${node(l.to)}`);
  return `${lines.join('\n')}\n`;
}

/** Every chart the map draws: its path from the root, and its text. */
export function chartsOf(map: Couplings): Map<string, string> {
  const links = linksOf(map);
  return new Map([...new Set(map.couplings.map((r) => r.area))].filter(Boolean).sort().map((area) => {
    const ids = map.couplings.filter((r) => r.area === area).map((r) => r.element);
    const here = links.filter((l) => ids.includes(l.from) || ids.includes(l.to));
    return [`${chartDir(map)}/${slug(area)}.mmd`, `${GENERATED}\n${flowchart(map, here, ids, area)}`];
  }));
}

/** Drawn files that no area of the map draws any more. */
export function orphanCharts(root: string, map: Couplings): string[] {
  const want = chartsOf(map);
  const dir = join(root, chartDir(map));
  return (isDir(dir) ? readdirSync(dir) : []).map((f) => `${chartDir(map)}/${f}`)
    .filter((p) => p.endsWith('.mmd') && !want.has(p) && !!readText(join(root, p))?.startsWith(GENERATED));
}

/** Charts that are missing, differ from what the map draws, or are drawn by no area. */
export const chartFaults = (root: string, map: Couplings): string[] => [
  ...[...chartsOf(map)].filter(([path, text]) => readText(join(root, path)) !== text).map(([path]) => `${path} is not what the map draws: run coupling.mjs charts`),
  ...orphanCharts(root, map).map((p) => `${p} is drawn by no area of the map: run coupling.mjs charts`),
];

/** One element's blast radius: a plain list, then the same as Mermaid. */
export function trace(map: Couplings, element: string): string {
  const links = downstream(map, element);
  const load = (id: string): string => map.couplings.find((r) => r.element === id)?.events?.['on-patch-load'] ?? '?';
  const list = links.map((l) => `  ${l.from} ${l.kind} ${l.to}${l.override ? ` (override ${l.override})` : ''}; ${l.to} on patch load: ${load(l.to)}\n`);
  return `${element} (on patch load: ${load(element)}) reaches ${new Set(links.map((l) => l.to)).size} element(s)\n`
    + `${list.join('')}\`\`\`mermaid\n${flowchart(map, links, [element])}\`\`\`\n`;
}
