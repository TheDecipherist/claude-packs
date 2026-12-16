// The README's performance graph: a light and a dark SVG and a plain table, all made from what scripts/compare-releases.mts measured,
// the last published release against this tree (docs/performance/). Nothing is drawn by
// hand: `counts --check` is red when the graph, the table or the picture element disagrees with the numbers.
// Colours are the dataviz reference palette's categorical slots 2 (orange, before) and 1 (blue, after), both modes checked by its validator.
import { join } from 'node:path';
import { readJson } from '../packs/base/hooks/lib/json.mts';

/** One measure a user feels: what it was on 1.8.2 and what it is on 2.0, with the evidence file each number came from. */
export interface Measure { id: string; label: string; unit: 'ms' | 's'; before: number; after: number; evidence: string; provisional?: boolean }
export const NUMBERS_FILE = 'docs/performance/1.8.2-node.json';
export const GRAPH_FILES = { light: 'docs/perf-light.svg', dark: 'docs/perf-dark.svg' } as const;

/** What scripts/compare-releases.mts writes: the release measured against this tree, and one row per thing waited for, in ms. */
interface Compared { rows: { event: string; oldP50: number; nowP50: number }[] }
const LABELS: Readonly<Record<string, string>> = {
  'the end of a turn': 'The end of a turn', 'a prompt': 'A prompt', 'a Bash call': 'A Bash call, before and after', 'a Write': 'A Write, before and after',
  'an Edit': 'An Edit, before and after', 'a Read': 'A Read, before and after', doctor: 'doctor, nothing changed', update: 'update, nothing changed',
};
const COMMAND = /^(?:doctor|update)$/;   // a command is told in seconds

/** The measures of a kit folder, in the graph's order; empty where it holds none. */
export function measuresOf(root: string): Measure[] {
  const rows = readJson<Compared>(join(root, NUMBERS_FILE))?.rows ?? [];
  return Object.entries(LABELS).flatMap(([event, label]): Measure[] => {
    const row = rows.find((r) => r.event === event);
    if (row === undefined) return [];
    const inUnit = (ms: number): number => (COMMAND.test(event) ? Math.round(ms / 10) / 100 : Math.round(ms));
    return [{ id: event, label, unit: COMMAND.test(event) ? 's' : 'ms', before: inUnit(row.oldP50), after: inUnit(row.nowP50), evidence: NUMBERS_FILE }];
  });
}

/** How much faster: 20.4x, 4.2x, 1.5x; a whole number from ten up. */
export const factorOf = (m: Measure): string => {
  const f = m.before / m.after;
  return `${f >= 10 ? Math.round(f) : f.toFixed(1)}x`;
};
const shown = (value: number, unit: string): string => `${value >= 1000 && unit === 'ms' ? value.toLocaleString('en-US') : value} ${unit}`;

interface GraphColours { surface: string; text: string; muted: string; before: string; after: string }
const COLOURS: Record<'light' | 'dark', GraphColours> = {
  light: { surface: '#fcfcfb', text: '#0b0b0b', muted: '#52514e', before: '#eb6834', after: '#2a78d6' },
  dark: { surface: '#1a1a19', text: '#f0efec', muted: '#c3c2b7', before: '#d95926', after: '#3987e5' },
};
const W = 760, LEFT = 24, BAR = 380, ROW = 66, TOP = 62;

/** The graph for one theme: a bar pair per measure, each row on its own scale (the before bar is the whole bar), the factor at the end. */
export function svgOf(measures: readonly Measure[], mode: 'light' | 'dark'): string {
  const c = COLOURS[mode];
  const height = TOP + measures.length * ROW + 12;
  const rows = measures.map((m, i) => {
    const y = TOP + i * ROW;
    const after = Math.max(3, Math.round((m.after / m.before) * BAR));
    return [
      `<text x="${LEFT}" y="${y + 12}" font-size="14" fill="${c.text}">${m.label}</text>`,
      `<rect x="${LEFT}" y="${y + 20}" width="${BAR}" height="12" rx="4" fill="${c.before}"/>`,
      `<text x="${LEFT + BAR + 8}" y="${y + 31}" font-size="12" fill="${c.muted}">${shown(m.before, m.unit)}</text>`,
      `<rect x="${LEFT}" y="${y + 36}" width="${after}" height="12" rx="4" fill="${c.after}"/>`,
      `<text x="${LEFT + after + 8}" y="${y + 47}" font-size="12" fill="${c.muted}">${shown(m.after, m.unit)}</text>`,
      `<text x="${W - LEFT}" y="${y + 47}" font-size="18" font-weight="600" text-anchor="end" fill="${c.text}">${factorOf(m)}</text>`,
    ].join('\n  ');
  });
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" role="img" aria-label="Before and after on one row for ${measures.length} measures, 1.8.2 against 2.0, with the factor at the end">`,
    `  <style>text{font-family:system-ui,-apple-system,"Segoe UI",sans-serif}</style>`,
    `  <rect width="${W}" height="${height}" fill="${c.surface}"/>`,
    `  <text x="${LEFT}" y="26" font-size="16" font-weight="600" fill="${c.text}">How long Claude waits: claude-packs 1.8.2 against 2.0</text>`,
    `  <rect x="${LEFT}" y="36" width="10" height="10" rx="2" fill="${c.before}"/><text x="${LEFT + 16}" y="45" font-size="12" fill="${c.muted}">1.8.2</text>`,
    `  <rect x="${LEFT + 56}" y="36" width="10" height="10" rx="2" fill="${c.after}"/><text x="${LEFT + 72}" y="45" font-size="12" fill="${c.muted}">2.0 (each row on its own scale; shorter is faster)</text>`,
    `  ${rows.join('\n  ')}`,
    '</svg>',
    '',
  ].join('\n');
}

/** The same numbers as a plain table, for readers without images. */
export function measureTable(measures: readonly Measure[]): string {
  const head = ['| What Claude waits for (median) | 1.8.2 | 2.0 | Faster by |', '|---|---|---|---|'];
  return [...head, ...measures.map((m) => `| ${m.label} | ${shown(m.before, m.unit)} | ${shown(m.after, m.unit)} | ${factorOf(m)} |`)].join('\n');
}

export const JOBS_FILE = 'docs/performance/1.8.2-synth-jobs.json';
/** What each job of scripts/synth-jobs.mts is made of, as the table tells it: the job's name, then its tool calls. */
const JOBS: Readonly<Record<string, string>> = {
  'Write a DSP module': 'a filter, its header and its test, built and tested (6 calls)',
  'Build a panel page': 'a page in C++ with its dials and curve, three edits to the layout, built (6 calls)',
  'Tune a sound': 'one constant in a filter, built (3 calls)',
  'Find and fix a bug': 'a search, a fix, a changed test, built and tested (6 calls)',
};

/** The jobs a synth is made of, timed whole: the hooks at the prompt, around every call and at the end of the turn, added up. */
export function jobsTable(root: string): string {
  const rows = readJson<Compared>(join(root, JOBS_FILE))?.rows ?? [];
  const lines = rows.map((r) => {
    const m: Measure = { id: r.event, label: r.event, unit: 's', before: Math.round(r.oldP50 / 10) / 100, after: Math.round(r.nowP50 / 10) / 100, evidence: JOBS_FILE };
    return `| ${m.label}: ${JOBS[r.event] ?? ''} | ${m.before.toFixed(2)} s | ${m.after.toFixed(2)} s | ${factorOf(m)} |`;
  });
  return ['| Building a synth, hook time for the whole job (median) | 1.8.2 | 2.0 | Faster by |', '|---|---|---|---|', ...lines].join('\n');
}

/** A graph in both themes, as GitHub shows the reader's own. */
export function pictureOf(files: { light: string; dark: string }, alt: string): string {
  return [
    '<picture>',
    `  <source media="(prefers-color-scheme: dark)" srcset="${files.dark}">`,
    `  <img src="${files.light}" alt="${alt}" width="${W}">`,
    '</picture>',
  ].join('\n');
}

/** The README block: the picture element with both themes, and the table under it. */
export function graphBlock(measures: readonly Measure[]): string {
  const alt = 'Bar pairs, 1.8.2 against 2.0: how long the hooks take at the end of a turn, at a prompt and around each tool call, and how long doctor and update take';
  return [pictureOf(GRAPH_FILES, alt), '', measureTable(measures)].join('\n');
}
