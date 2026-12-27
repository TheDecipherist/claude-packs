// The mock-up studio's state (KWB-525), one JSON file in the project (docs/editor/mockup.json by default, kept in git: the prompts
// with every version, each picture's exact prompt, settings, references and verdict, the jobs). The pictures themselves are in the
// git-ignored references (design/reference/mockup/), as design-the-edit-layer keeps references. Written whole, through a temporary
// file and a rename, by the server alone: the CLI reaches the state through the server's routes, so there is one writer.
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Places } from './mockup-model.mts';
import { DEFAULT_PLACES, readText } from './mockup-model.mts';
import type { ModelInfo, PageKind, Settings } from './mockup-openart.mts';
import type { Parts } from './mockup-prompts.mts';

export type ImageVerdict = 'pending' | 'approved' | 'declined';
export type Shown = 'shown' | 'missing' | 'wrong';
export interface Ref { role: 'style' | 'base'; image: string; file: string; url: string | null }
export interface ImageRec {
  id: string; page: string; job: string; mode: 'page' | 'edit'; action: string; section: string | null; change: string | null;
  prompt: string; settings: Settings; references: Ref[]; file: string; url: string | null; status: ImageVerdict; parent: string | null;
  credits: number | null; at: string;
}
export interface Job {
  id: string; type: 'cost' | 'generate' | 'models'; status: 'queued' | 'taken' | 'done' | 'failed'; at: string;
  page: string | null; mode: 'page' | 'edit'; section: string | null; change: string | null; settings: Settings | null;
  action: string; prompt: string; references: Ref[]; credits: number | null; error: string | null; images: string[];
}
export interface State {
  version: 1; synth: string; maker: string; parts: Parts; images: ImageRec[]; style: string | null; bases: Record<string, string>;
  kinds: Record<string, PageKind>; webPages: string[]; shown: Record<string, Record<string, Shown>>;
  openart: { models: ModelInfo[]; costs: Record<string, number>; at: string | null }; jobs: Job[];
}

export function emptyState(synth: string, maker: string): State {
  return { version: 1, synth, maker, parts: { global: {}, pages: {} }, images: [], style: null, bases: {}, kinds: {}, webPages: [], shown: {}, openart: { models: [], costs: {}, at: null }, jobs: [] };
}

/** The state at `file`, or a fresh one; a file that does not parse is an error, never silently replaced. */
export function readState(file: string, synth: string, maker: string): State {
  const text = readText(file);
  if (text === null) return emptyState(synth, maker);
  const parsed = JSON.parse(text) as Partial<State>;
  return { ...emptyState(synth, maker), ...parsed };
}

export function writeState(file: string, state: State): void {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(state, null, 1)}\n`);
  renameSync(tmp, file);
}

/** The project's places: the defaults, with layout.json "mockup" (and census-first's "census" file names) over them. */
export function placesOf(root: string): { places: Places; synth: string; maker: string } {
  let layout: Record<string, unknown> = {};
  try { layout = JSON.parse(readText(join(root, '.claude/layout.json')) ?? '{}') as Record<string, unknown>; } catch { layout = {}; }
  const obj = (v: unknown): Record<string, unknown> => (v !== null && typeof v === 'object' ? v as Record<string, unknown> : {});
  const own = obj(layout['mockup']);
  const census = obj(layout['census']);
  const text = (v: unknown, d: string): string => (typeof v === 'string' && v ? v : d);
  const places: Places = {
    census: text(own['census'] ?? census['file'], DEFAULT_PLACES.census), pages: text(own['pages'] ?? census['pages'], DEFAULT_PLACES.pages),
    shape: text(own['shape'], DEFAULT_PLACES.shape), params: text(own['params'], DEFAULT_PLACES.params), state: text(own['state'], DEFAULT_PLACES.state),
    images: text(own['images'], DEFAULT_PLACES.images), prompts: text(own['prompts'], DEFAULT_PLACES.prompts),
    check: typeof own['check'] === 'string' && own['check'] ? own['check'] : null,
    exempt: [own['exempt'], census['exempt']].flat().filter((x): x is string => typeof x === 'string'),
    maxLabel: typeof own['maxLabel'] === 'number' ? own['maxLabel'] : DEFAULT_PLACES.maxLabel,
    off: [own['off']].flat().filter((x): x is string => typeof x === 'string'),
  };
  const name = text(own['synth'] ?? layout['name'], root.split('/').filter(Boolean).at(-1) ?? 'SYNTH');
  return { places, synth: name, maker: text(own['maker'] ?? process.env['SYNTH_MAKER'], 'THE MAKER') };
}

const slug = (page: string): string => page.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'page';

/** The page's prompt document (write-an-image-prompt rule 7: saved in the project before it is shown, every version kept, the
 *  newest first): the assembled prompt, then each part's versions with their notes. */
export function exportPage(root: string, places: Places, page: string, assembled: string, state: State): string {
  const file = join(root, places.prompts, `${slug(page)}.md`);
  const lines = ['<!-- audience: outside -->', `# ${state.synth} mock-up: ${page}`, '', 'Written by the mock-up studio (mockup-studio); edit it in the studio, not here.', '', '## The prompt now', '', '```', assembled, '```', '', '## Every version of each part, the newest first', ''];
  const own = state.parts.pages[page] ?? {};
  for (const [part, versions] of [...Object.entries(state.parts.global), ...Object.entries(own)]) {
    if (!versions?.length) continue;
    lines.push(`### ${part}${part in own && part in state.parts.global ? ' (this page)' : ''}`, '');
    for (const v of [...versions].reverse()) lines.push(`> ${v.at}: ${v.note}`, '', '```', v.text, '```', '');
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${lines.join('\n')}\n`);
  return file;
}
