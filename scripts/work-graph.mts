// The README's graph of where the hours go when a synth is built: one row per kind of work, one panel per synth, all on one scale, from what
// scripts/work-hours.mts counted (docs/performance/synth-work.json). Never drawn by hand: `counts --check` is red when they disagree.
import { join } from 'node:path';
import { readJson } from '../packs/base/hooks/lib/json.mts';
import { pictureOf } from './counts-graph.mts';
import { TOPIC, type Topic } from './work-topics.mts';

export const WORK_FILE = 'docs/performance/synth-work.json';
export const WORK_GRAPHS = { light: 'docs/work-light.svg', dark: 'docs/work-dark.svg' } as const;
/** One synth's hours, as work-hours.mts writes them. */
export interface SynthWork { label: string; from: string; to: string; hours: Record<Topic, number> }

export const workOf = (root: string): SynthWork[] => readJson<{ synths: SynthWork[] }>(join(root, WORK_FILE))?.synths ?? [];

const ROWS: readonly Topic[] = [TOPIC.engines, TOPIC.filters, TOPIC.modulation, TOPIC.effects, TOPIC.routing, TOPIC.params, TOPIC.panel,
  TOPIC.tests, TOPIC.bugs, TOPIC.rest];
const COLOURS = {
  light: { surface: '#fcfcfb', text: '#0b0b0b', muted: '#52514e', rule: '#d9d8d3', bar: '#2a78d6' },
  dark: { surface: '#1a1a19', text: '#f0efec', muted: '#c3c2b7', rule: '#3a3a38', bar: '#3987e5' },
} as const;
const W = 760, LEFT = 24, NAMES = 222, PANEL = 168, BAR = 126, ROW = 26, TOP = 92;

/** Whole hours: the split is an estimate, and a decimal would claim more. */
const shown = (hours: number): string => (hours === 0 ? '0' : hours < 1 ? 'under 1' : String(Math.round(hours)));

export function workSvg(synths: readonly SynthWork[], mode: 'light' | 'dark'): string {
  const c = COLOURS[mode];
  const height = TOP + ROWS.length * ROW + 14;
  const most = Math.max(1, ...synths.flatMap((s) => ROWS.map((row) => s.hours[row])));
  const heads = synths.map((s, i) => `<text x="${LEFT + NAMES + i * PANEL}" y="66" font-size="13" font-weight="600" fill="${c.text}">${s.label}</text>`);
  const rules = synths.map((_, i) => {
    const x = LEFT + NAMES + i * PANEL;
    return `<line x1="${x}" y1="${TOP - 14}" x2="${x}" y2="${height - 14}" stroke="${c.rule}" stroke-width="1"/>`;
  });
  const rows = ROWS.map((row, r) => {
    const y = TOP + r * ROW;
    const bars = synths.map((s, i) => {
      const x = LEFT + NAMES + i * PANEL;
      const width = Math.round((s.hours[row] / most) * BAR);
      const bar = width > 0 ? `<rect x="${x}" y="${y - 10}" width="${width}" height="14" rx="3" fill="${c.bar}"/>` : '';
      return `${bar}<text x="${x + width + 6}" y="${y + 2}" font-size="12" fill="${c.muted}">${shown(s.hours[row])}</text>`;
    });
    return [`<text x="${LEFT}" y="${y + 2}" font-size="13" fill="${c.text}">${row}</text>`, ...bars].join('\n  ');
  });
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" role="img" aria-label="Hours of agent work for ${synths.length} synths, by kind of work">`,
    '  <style>text{font-family:system-ui,-apple-system,"Segoe UI",sans-serif}</style>',
    `  <rect width="${W}" height="${height}" fill="${c.surface}"/>`,
    `  <text x="${LEFT}" y="26" font-size="16" font-weight="600" fill="${c.text}">Where the time goes when Claude builds a synth</text>`,
    `  <text x="${LEFT}" y="44" font-size="12" fill="${c.muted}">Hours of agent work, about; agents working side by side each count</text>`,
    ...heads.map((h) => `  ${h}`), ...rules.map((l) => `  ${l}`),
    `  ${rows.join('\n  ')}`,
    '</svg>', '',
  ].join('\n');
}

/** The README block: the graph in both themes, and the same numbers as a table folded under it. */
export function workBlock(synths: readonly SynthWork[]): string {
  return [
    pictureOf(WORK_GRAPHS, 'Hours of agent work for three synths, by kind of work; the table below holds the same numbers'), '',
    '<details><summary>The same numbers as a table</summary>', '',
    `| Hours of agent work | ${synths.map((s) => s.label).join(' | ')} |`,
    `|---|${synths.map(() => '---').join('|')}|`,
    ...ROWS.map((row) => `| ${row} | ${synths.map((s) => shown(s.hours[row])).join(' | ')} |`), '',
    '</details>',
  ].join('\n');
}
