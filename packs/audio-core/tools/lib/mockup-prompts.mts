// The mock-up studio's prompts (KWB-525): a page's prompt is assembled from parts, each kept with every version.
//   style   the main prompt: medium, colours (measured hex values), materials, the approved style picture's role. Shared.
//   header  the top bar, the same on every page (the-header-is-the-same-on-every-page). Shared.
//   tabs    the page tabs, the page's own tab chosen. Per page.
//   main    the page's sections and their controls, written from the census. Per page.
//   footer  what runs along the foot (a ribbon, a keyboard). Per page, empty by default.
//   rules   the hard rules, kept away from every label (write-an-image-prompt rule 11). Shared.
// A shared part may be overridden on one page. `{synth}`, `{maker}` and `{page}` are filled at assembly. Seeds are written from the
// census by write-an-image-prompt's rules: every printed word in double quotes, counts in capitals, a value box showing its value.
import type { Control, Model, PageModel, Section } from './mockup-model.mts';

export const PARTS = ['style', 'header', 'tabs', 'main', 'footer', 'rules'] as const;
export type PartName = typeof PARTS[number];
export const SHARED: readonly PartName[] = ['style', 'header', 'rules'];
export interface Version { text: string; at: string; note: string }
export interface Parts { global: Partial<Record<PartName, Version[]>>; pages: Record<string, Partial<Record<PartName, Version[]>>> }
export interface Vars { synth: string; maker: string }
export interface Piece { part: PartName | 'edit'; text: string }

const WORDS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN',
  'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN', 'TWENTY'];
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
/** A count in capitals, as the prompts state counts (a numeral is printed as a label: write-an-image-prompt rule 10). */
export const count = (n: number): string => WORDS[n] ?? String(n);

/** The settings a range lists ("LPF24A, HPF, BPF (11 types)" gives LPF24A, HPF, BPF), or none when it is a span like 0-127. */
export function settingsOf(range: string): string[] {
  if (!/[,;]/.test(range)) return [];
  return range.split(/[,;]/).map((v) => v.replace(/\(.*?\)/g, '').trim()).filter(Boolean);
}

/** One control as the prompt draws it, its label quoted. */
export function describe(c: Control): string {
  const label = `"${c.label}"`;
  const kind = c.kind.toLowerCase();
  if (/handle|envelope point|point on/.test(kind)) return 'a small square handle on the section\'s display';
  if (kind.startsWith('knob') || kind.startsWith('depth')) return `knob ${label}`;
  if (kind.startsWith('switch')) return `key ${label} with a small lamp above it`;
  if (kind.startsWith('choice') || kind.startsWith('note')) {
    const set = settingsOf(c.range);
    if (set.length >= 2 && set.length <= 6 && set.every((s) => s.length <= 12)) {
      const at = Math.max(0, set.findIndex((s) => c.start !== null && s.toLowerCase() === c.start.toLowerCase()));
      return `ONE row of ${count(set.length)} keys sharing their edges, marked ${set.map((s) => `"${s}"`).join(', ')}, the ${ORDINALS[at] ?? 'first'} key lit, with ${label} under them`;
    }
    const shown = c.start ?? set[0] ?? '';
    return shown ? `value box ${label} showing "${shown}"` : `value box ${label} showing its current setting`;
  }
  if (kind.startsWith('text')) return c.start ? `text field ${label} showing "${c.start}"` : `text field ${label}`;
  return `${c.kind.replace(/\s*\(.*?\)/g, '').trim() || 'control'} ${label}`;
}

function sectionLine(s: Section): string {
  const drawn = s.controls.map(describe);
  const n = s.controls.length;
  const shape = n <= 6 ? `ONE row of EXACTLY ${count(n)} control${n === 1 ? '' : 's'}` : `EXACTLY ${count(n)} controls in ${count(Math.ceil(n / 6))} rows`;
  const many = s.instances ? ` Drawn ONCE, for the chosen one of ${count(s.instances.count)} ${s.instances.concept}s, the same section in the same place on each.` : '';
  return `- "${s.name}": ${shape}, in this order: ${drawn.join(', ')}.${many}`;
}

/** The page's main part, from the census: each section in the page map's order, each control in its place. */
export function seedMain(page: PageModel): string {
  return [`THE PAGE, below the page tabs: EXACTLY ${count(page.sections.length)} sections, each headed by its bar with its name, in this order:`, ...page.sections.map(sectionLine)].join('\n');
}

/** The page tabs: the pages of the page's mode, its own chosen. A view in parentheses ("SOUND (DRUM)") is no tab of its own. */
export function seedTabs(page: PageModel, model: Model): string {
  const tabs = [...new Set(model.pages.filter((p) => p.mode === page.mode && !/\(/.test(p.tab)).map((p) => p.tab))];
  const own = page.tab.replace(/\s*\(.*\)$/, '');
  const at = Math.max(0, tabs.indexOf(own));
  return `THE PAGE TABS, ONE row of folder tabs under the top bar: EXACTLY ${count(tabs.length)} tabs of equal width, in this order: ${tabs.map((t) => `"${t}"`).join(', ')}. The ${ORDINALS[at] ?? `number ${count(at + 1)}`} tab is the chosen one, a shade lighter and joined to the page below.`;
}

const STYLE = `A software editor for the {synth} synthesizer, its {page} page: one finished screenshot of a shipping audio plugin's window, drawn straight-on and flat at one-to-one pixels, crisp and high-resolution. The attached image is the approved design of this editor: copy its visual style exactly; only the layout and the controls described below differ, and the words decide every element. Text in double quotes is printed exactly as written, and no other text appears anywhere.

THE PAGE AND COLOURS:
- Each section is headed by a bar of its section colour, its name in white at the bar's left end; card bodies stay dark and are never filled with their colour.
- Every label is bold condensed capitals, one line, directly under its control.

THE KNOBS: compact and all one size, a white indicator stripe, a fine tick scale around each, the name under it.

THE CHOICES: a choice of a few settings is a row of keys sharing their edges, each marked with its setting, the chosen key lit. A choice of many is a value box: a small recessed window showing its current value.

THE SCALE: dense and compact; the type small and crisp like real interface text.`;

const HOUSE_HEADER = ['- The main volume knob, "VOLUME" under it.', '- ONE pair of small keys, down and up, "OCTAVE" above them.',
  '- TWO small keys right after the next button: "FAV" and "SAVE".', '- At the far right TWO keys stacked in ONE column: "EDIT" on the upper key, "SETTINGS" on the lower.'];

function seedHeader(model: Model): string {
  const own = model.header.map((c) => `- ${describe(c).replace(/^./, (x) => x.toUpperCase())}.`);
  return ['THE TOP BAR, one band across the top, every item vertically centred, from left to right:',
    '- The logo: "{synth}" in the panel\'s own lettering; on the SAME line right after it, a little smaller, in the same lettering, "by {maker}".',
    '- The program display, a recessed window naming the current program, a small square button marked "<" directly at its left and a small square button marked ">" directly at its right.',
    ...(own.length ? own : HOUSE_HEADER)].join('\n');
}

const RULES = 'HARD RULES: the program display has its previous "<" and next ">" buttons, one at each side. Each control appears once, with its name exactly as quoted, under it; each section heading appears once. Card bodies stay dark and are never filled with their colour. There are no dropdowns, no pop-ups, no slide toggles, no arrows, no pointer lines, no callouts and no annotation marks: the page is a product, not a diagram. No illustration style, no perspective, no hands, no watermark.';

/** An edit-a-picture prompt: ONE section changes, everything else stays pixel for pixel (the CS6x rounds: a whole regeneration re-rolls all). */
export function editPrompt(section: string, change: string): string {
  return [`Edit the attached picture. Change ONLY the section headed "${section}". Everything else stays exactly as it is in the attached picture, pixel for pixel: the top bar, the page tabs, every other section, knob and display, all words, all colours. Keep every colour exactly as in the attached picture: no tint, no hue shift, no colour grading, no new colours.`,
    'Text in double quotes is printed exactly as written, and no other text appears anywhere.',
    `The change: ${change.trim()}`,
    'Hard rules, for the whole picture: only the region named in the first sentence changes; no extra sections, no pop-ups, no menus, no arrows, no extra text, no watermark.'].join('\n');
}

/** The versions of a part: a shared part's (page null) or a page's own (for a shared part, the page's override, often none). */
export function history(parts: Parts, page: string | null, part: PartName): Version[] {
  return (page === null ? parts.global[part] : parts.pages[page]?.[part]) ?? [];
}

/** Saves a new version of a part; false when the text is the current one (no version is made of nothing). */
export function savePart(parts: Parts, page: string | null, part: PartName, text: string, note: string, at: string): boolean {
  if (page === null && !SHARED.includes(part)) throw new Error(`${part} is a page's own part: name the page`);
  const list = history(parts, page, part);
  if (list.at(-1)?.text === text) return false;
  const next = [...list, { text, at, note }];
  if (page === null) parts.global[part] = next;
  else parts.pages[page] = { ...parts.pages[page], [part]: next };
  return true;
}

/** Writes every missing part's first version from the census; parts that exist are kept as they are. */
export function seedParts(model: Model, _vars: Vars, at: string, parts: Parts = { global: {}, pages: {} }): Parts {
  const seed = (page: string | null, part: PartName, text: string): void => { if (!history(parts, page, part).length) savePart(parts, page, part, text, 'seeded from the census', at); };
  seed(null, 'style', STYLE);
  seed(null, 'header', seedHeader(model));
  seed(null, 'rules', RULES);
  for (const p of model.pages) {
    seed(p.name, 'tabs', seedTabs(p, model));
    seed(p.name, 'main', seedMain(p));
    if (!history(parts, p.name, 'footer').length) parts.pages[p.name] = { ...parts.pages[p.name], footer: [] };
  }
  return parts;
}

/** The text a part has on a page: the page's own version, else the shared one. */
export function currentText(parts: Parts, page: string, part: PartName): string {
  return (history(parts, page, part).at(-1) ?? history(parts, null, part).at(-1))?.text ?? '';
}

/** The page's prompt: its parts in order, the empty ones left out, the placeholders filled. */
export function assemble(parts: Parts, page: string, vars: Vars): { text: string; pieces: Piece[] } {
  const fill = (t: string): string => t.replace(/\{synth\}/g, vars.synth).replace(/\{maker\}/g, vars.maker).replace(/\{page\}/g, page);
  const pieces = PARTS.map((part) => ({ part, text: fill(currentText(parts, page, part)).trim() })).filter((p) => p.text);
  return { text: pieces.map((p) => p.text).join('\n\n'), pieces };
}

const WEB_STYLE = `High-fidelity web page screenshot of the {synth} site, its {page} page, modern product design, crisp legible interface text, flat design, no photo elements. A FULL-LENGTH SCROLLING PAGE CAPTURE of the page, desktop layout, tall portrait canvas showing the entire page from top to bottom. The attached image is the approved design: copy its visual style exactly. Text in double quotes is printed exactly as written, and no other text appears anywhere.

THE COLOURS: write each as a #RRGGBB value measured from the reference.`;

/** A web page's own parts (the ui-mockup skill's full-page framing): its style, header, main and footer, never the editor's. */
export function seedWebPage(parts: Parts, page: string, at: string): void {
  const seed = (part: PartName, text: string): void => { if (!history(parts, page, part).length) savePart(parts, page, part, text, 'seeded for a web page', at); };
  seed('style', WEB_STYLE);
  seed('header', 'THE HEADER, one band across the top: the logo "{synth}" at the left, then the navigation links.');
  seed('main', 'THE PAGE, from top to bottom: the hero, then EXACTLY THREE sections.');
  seed('footer', 'THE FOOTER, one band along the foot.');
  seed('rules', 'HARD RULES: consistent alignment, one coherent design system, no watermark, no stock imagery, no 3D, no hands, no photograph.');
}
