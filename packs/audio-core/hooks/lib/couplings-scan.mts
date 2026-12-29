// What the code and the census say about couplings: the stateful elements a text declares, the couplings a static read can find,
// and the merge of both into the map as candidates for a person to review.
import { covered, findRow } from './couplings.mts';
import type { Candidate, Census, Couplings, Detect, Row } from './couplings.mts';
import { escapeRegExp } from './glob.mts';

// The first captured group is the element's name. A project's "detect" list in the map replaces these.
const DETECT: readonly Detect[] = [
  { kind: 'select', pattern: String.raw`\bjuce::ComboBox\s+(\w+)\s*[;{]` },
  { kind: 'switch', pattern: String.raw`\bjuce::ToggleButton\s+(\w+)\s*[;{]` },
  { kind: 'list', pattern: String.raw`\bjuce::ListBox\s+(\w+)\s*[;{]` },
  { kind: 'tab', pattern: String.raw`\bjuce::Tabbed(?:Component|ButtonBar)\s+(\w+)\s*[;{]` },
  { kind: 'select', pattern: String.raw`\b(?:class|struct)\s+(\w*(?:Select|Selector|Dropdown|Combo))\b(?!\s*;)` },
  { kind: 'lamp', pattern: String.raw`\b(?:class|struct)\s+(\w*(?:Lamp|Led))\b(?!\s*;)` },
  { kind: 'screen', pattern: String.raw`\b(?:class|struct)\s+(\w*(?:Screen|Display|Lcd))\b(?!\s*;)` },
  { kind: 'tab', pattern: String.raw`\b(?:class|struct)\s+(\w*(?:Tab|Tabs))\b(?!\s*;)` },
  { kind: 'switch', pattern: String.raw`\b(?:class|struct)\s+(\w*(?:Switch|Toggle))\b(?!\s*;)` },
  { kind: 'list', pattern: String.raw`\b(?:class|struct)\s+(\w*(?:List|Browser))\b(?!\s*;)` },
  { kind: 'page', pattern: String.raw`\b(?:class|struct)\s+(\w*Page)\b(?!\s*;)` },
  { kind: 'select', pattern: String.raw`<(?:select|Select|Dropdown)\b[^>]*?\b(?:id|name)=["']([^"']+)["']` },
];
export const CODE_FILE = /\.(?:c|cc|cpp|h|hpp|mm|m|js|jsx|ts|tsx|mts|html|svelte|vue|swift|rs)$/;

export function detect(map: Couplings | null, text: string): { name: string; kind: string }[] {
  const found = new Map<string, string>();
  for (const d of map?.detect ?? DETECT)
    for (const m of text.matchAll(new RegExp(d.pattern, 'g'))) if (m[1] && !found.has(m[1])) found.set(m[1], d.kind);
  return [...found].map(([name, kind]) => ({ name, kind }));
}

const namesOf = (row: Row): string[] => [row.element, ...(row.names ?? [])];
const word = (name: string): string => `(?<![\\w])${escapeRegExp(name)}(?![\\w])`;
export const mentions = (row: Row, text: string): boolean => namesOf(row).some((n) => new RegExp(word(n)).test(text));

// Each outermost brace block that follows a ")": a function, a callback or a branch with all it holds.
function blocksOf(text: string): string[] {
  const out: string[] = [];
  let end = 0;
  for (const m of text.matchAll(/\)\s*(?:const|noexcept|override|final|=>|\s)*\{/g)) {
    const open = m.index + m[0].length - 1;
    if (open < end) continue;
    let depth = 0;
    for (end = open; end < text.length; end += 1) {
      if (text[end] === '{') depth += 1;
      else if (text[end] === '}' && --depth === 0) break;
    }
    out.push(text.slice(open, end + 1));
  }
  return out;
}

const READ = String.raw`\s*(?:\.|->)\s*(?:get\w*|value\w*|is[A-Z]\w*|selected\w*|load)\b`;
const WRITE = String.raw`\s*(?:(?:\.|->)\s*((?:set|clear|add|reset|select|update|show|repaint)\w*)|=(?!=))`;
const edgeKind = (verb: string): string => (/^(?:add|clear|setRange|setItems|setChoices)/.test(verb) ? 'indexes'
  : /^(?:setText|setLit|setVisible|setLabel|show|repaint|update)/.test(verb) ? 'shows' : 'resets');

const hit = (row: Row, block: string, tail: string): RegExpExecArray | null =>
  namesOf(row).map((n) => new RegExp(word(n) + tail).exec(block)).find((m) => m !== null) ?? null;

/** Couplings a static read finds: a block that reads one element and writes another, and two elements on one parameter. */
export function staticCandidates(map: Couplings, texts: readonly string[]): Candidate[] {
  const out: Candidate[] = [];
  for (const block of texts.flatMap(blocksOf)) {
    const reads = map.couplings.filter((r) => hit(r, block, READ));
    for (const target of map.couplings) {
      const write = hit(target, block, WRITE);
      if (write) for (const from of reads) if (from !== target) out.push({ from: from.element, to: target.element, by: 'static', kind: edgeKind(write[1] ?? '') });
    }
  }
  const shows = (r: Row): boolean => r.kind === 'lamp' || r.kind === 'screen';
  for (const a of map.couplings.filter((r) => !shows(r)))
    for (const b of map.couplings.filter(shows))
      if (a.params?.some((p) => b.params?.includes(p))) out.push({ from: a.element, to: b.element, by: 'static', kind: 'shows' });
  return out;
}

export const censusCandidates = (map: Couplings, census: Census): Candidate[] => census.moves.flatMap((m) =>
  m.changed.map((to): Candidate => ({ from: findRow(map, m.element)?.element ?? m.element, to: findRow(map, to)?.element ?? to, by: 'census' })));

/** The map with the new candidates added, and those it already covers dropped. */
export function mergeCandidates(map: Couplings, found: readonly Candidate[]): Couplings {
  const by = new Map<string, Candidate>();
  for (const c of [...(map.candidates ?? []), ...found]) if (c.from !== c.to && !covered(map, c.from, c.to)) by.set(`${c.from}\n${c.to}`, c);
  return { ...map, candidates: [...by.values()] };
}
