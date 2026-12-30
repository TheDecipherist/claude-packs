// .claude/layout.json is the one source of truth for where things live:
//   { "folders": { name: { "path", "purpose" } }, "concepts": { concept: [folderName | glob, ...] } }
// Rules, lesson checks, the folder-law hook and the CLAUDE.md layout section all read it. Nothing is kept between calls:
// a layout read is always the file as it is now (no memo, so no stale one).
import { join } from 'node:path';
import { readText, slash } from './files.mts';
import { allWithModuleForms } from './glob.mts';
import { parseJson } from './json.mts';
import type { Layout, LayoutFolder } from './types.d.mts';

const EMPTY = (): Layout => ({ folders: {}, concepts: {} });

/** The project's layout; an empty one when the file is missing or is not JSON. */
export function readLayout(root: string): Layout {
  const text = readText(join(root, '.claude', 'layout.json'));
  if (text === null) return EMPTY();
  const parsed = parseJson<Layout | null>(text, null);
  return parsed !== null && typeof parsed === 'object' ? parsed : EMPTY();
}

// layout.disable lists pack items a project switches off because it already has its own:
// "checks/one-seeded-random.json", "hooks/no-shipped-images.mjs", "rules/x.md", "skills/gpu-capture". Read by the install
// (lib/packs.mts) and, so a disable holds at once and not only at the next update (KWB-630), by the runner and lesson-checks.
export function isDisabled(layout: Partial<Pick<Layout, 'disable'>>, packRel: string): boolean {
  const p = slash(packRel);
  return (layout.disable ?? []).some((d) => p === d || p.startsWith(`${d.replace(/\/$/, '')}/`));
}

// A concept entry is a folder name (expands to "<path>/**"), "kind:<k>" (every folder whose
// "kind" is k, e.g. "kind:copy" for the copy trees; none is no glob), or a raw glob.
export function conceptGlobs(layout: Layout, concept: string): string[] | null {
  const entries = layout.concepts?.[concept];
  if (!entries) return null;
  const out: string[] = [];
  for (const e of entries) {
    const folder: LayoutFolder | undefined = layout.folders?.[e];
    const globs = folder ? [`${folder.path}/**`] : e.startsWith('kind:') ? foldersOfKind(layout, e.slice(5)).map((p) => `${p}/**`) : [e];
    for (const glob of globs) if (!out.includes(glob)) out.push(glob);
  }
  return allWithModuleForms(out);   // KWB-198: a TypeScript glob names .mts and .cts too
}

// The paths of every layout folder of one kind ("copy": read-only copies of another project's code).
export function foldersOfKind(layout: Layout, kind: string): string[] {
  return Object.values(layout.folders ?? {}).filter((f) => f.kind === kind).map((f) => f.path.replace(/\/+$/, ''));
}

/** The concepts and kinds that say a folder draws the editor: the one list every hook that picks the UI's folders reads (KWB-391). */
const UI_NAMES: readonly string[] = ['ui', 'painter', 'editor'];

/** The globs of the folders that draw the UI, found by what they are: the folder `ui`, the folders the concepts ui, painter and editor
 *  name, a kind whose concepts say so and the folder it is `in`, and the code globs of the layout's `looks`. Empty when it names none. */
export function uiGlobs(layout: Layout): string[] {
  const out: string[] = [];
  const add = (globs: readonly string[]): void => { for (const g of globs) if (!out.includes(g)) out.push(g); };
  const folder = (key: string): string[] => (layout.folders?.[key] ? [`${layout.folders[key].path.replace(/\/+$/, '')}/**`] : []);
  add(folder('ui'));
  for (const c of UI_NAMES) add(conceptGlobs(layout, c) ?? []);
  for (const kind of Object.values(layout.kinds ?? {})) if (kind.in && (kind.concepts ?? []).some((c) => UI_NAMES.includes(c))) add(folder(kind.in));
  for (const look of layout.looks ?? []) add(look.code ?? []);
  return out;
}

// Concepts from packs that aren't installed (e.g. "world" in a project without the stellix pack)
// are skipped; a rule must still resolve to at least one glob.
export function globsForConcepts(layout: Layout, concepts: readonly string[]): string[] {
  const out: string[] = [];
  for (const c of concepts) for (const g of conceptGlobs(layout, c) ?? []) if (!out.includes(g)) out.push(g);
  if (out.length === 0) throw new Error(`none of the concepts [${concepts.join(', ')}] exist in .claude/layout.json`);
  return out;
}

// Folders that may hold source code: every folder except docs/tools, deepest first.
// src/ is a code folder unless the layout names folders inside it: then a file belongs in one of those (KWB-78: a Python project's src/new.py was refused).
export function codeFolders(layout: Layout): string[] {
  const folders = Object.entries(layout.folders ?? {});
  const src = layout.folders?.['src']?.path;
  const split = folders.some(([, f]) => f.path.startsWith(`${src}/`));
  return folders
    .filter(([name]) => !['docs', 'tools'].includes(name) && !(name === 'src' && split))
    .map(([, f]) => f.path)
    .sort((a, b) => b.length - a.length);
}

/** The project's one scratch folder (no trailing slash): the layout's `scratch`, else out/scratch. stay-inside names it and
 *  protect-vendor lets it be written, so the advice of one is never refused by the other (KWB-329, KWB-287). */
export const scratchFolder = (layout: Layout): string =>
  (typeof layout.scratch === 'string' && layout.scratch.trim() ? layout.scratch.trim() : 'out/scratch').replace(/^\.\/|\/+$/g, '');

/** The instrument's declared kind (guards.instrument.kind), or null when the layout does not say: the one reader of it, for the
 *  installer's reproduction law and for a lesson check's notForKinds (KWB-347). */
export function instrumentKindOf(layout: Layout): 'reproduction' | 'original' | null {
  const instrument = layout.guards?.['instrument'];
  const kind = instrument !== null && typeof instrument === 'object' ? (instrument as Record<string, unknown>)['kind'] : undefined;   // the project's own keys
  return kind === 'reproduction' || kind === 'original' ? kind : null;
}

// "@alias" entries in a check's exclude/globs resolve to layout.files[alias]; other entries pass through.
export function resolveAliases(layout: Layout, entries: readonly string[] = []): string[] {
  return entries.map((e) => (e.startsWith('@') ? layout.files?.[e.slice(1)] ?? `__missing_alias_${e.slice(1)}__` : e));
}
