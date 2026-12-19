// What the reference library holds, and what a project may not keep a copy of (KWB-443, KWB-444; the user, 2026-12-19: "it
// shouldnt keep a copy in the project, only the library", and the same chip never read again for the next machine).
// library-first judges by these; the library itself answers whether a part is
// filed, through its own tools/chip-plan.mjs (one resolver, tools/part-core.mjs: a maker's prefix and a package suffix off).
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { basename, extname, join, relative, sep } from 'node:path';
import { globToRegExp } from './glob.mts';
import { parseJson } from './json.mts';

/** A repository is the reference library when it carries the library's own resolver. */
export const isLibrary = (root: string): boolean => existsSync(join(root, 'tools', 'chip-plan.mjs')) && existsSync(join(root, 'chips'));

/** The files a project keeps about its circuits beside the library's reports: the change order and the table that sets the
 *  reports against the code (read-a-circuit-diagram, items 8 and 10). A layout adds its own: `guards.libraryFirst.keep`. */
export const KEPT = ['**/change-order.md', '**/code-check.md'];

export type LibraryKind = 'a chip page' | 'a data sheet' | 'a circuit report';

/** What kind of library page a project path is, or null when it is the project's own (code, its notes, a kept file). */
export function libraryKindOf(root: string, path: string, keep: readonly string[] = []): LibraryKind | null {
  const rel = relative(root, path).split(sep).join('/');
  if (rel.startsWith('..') || [...KEPT, ...keep].some((g) => globToRegExp(g).test(rel))) return null;
  const parts = rel.split('/');
  const ext = extname(rel).toLowerCase();
  if (parts.includes('datasheets')) return 'a data sheet';
  if (parts.includes('chips') && (ext === '.md' || ext === '.pdf' || basename(rel) === 'seen-in.json')) return 'a chip page';
  if (parts.includes('circuits') && (ext === '.md' || ext === '.cir')) return 'a circuit report';
  return null;
}

/** The part folder a library path writes into: `chips/<maker>/<slug>/...`, with the part's number (the page's own name when it
 *  is the folder's page, else the folder's). */
export function partFolderOf(library: string, path: string): { folder: string; part: string } | null {
  const [shelf, maker, slug, ...rest] = relative(library, path).split(sep);
  if (shelf !== 'chips' || maker === undefined || slug === undefined || !rest.length) return null;
  const file = rest.join('/');
  const page = file.toLowerCase() === `${slug}.md` ? file.replace(/\.md$/i, '') : slug;
  return { folder: join(library, 'chips', maker, slug), part: page };
}

export interface Filed { status: 'filed' | 'variant' | 'new'; part?: string; path?: string }

/** The library's own answer for a number (chip-plan --part --json), or null when it cannot answer (no resolver, a fault). */
export function filedAs(library: string, number: string): Filed | null {
  const run = spawnSync(process.execPath, [join(library, 'tools', 'chip-plan.mjs'), '--part', number, '--json'], { cwd: library, encoding: 'utf8', timeout: 8000 });
  if (run.status !== 0) return null;
  return parseJson<Filed[]>(run.stdout)?.[0] ?? null;
}

/** The number as the library compares it. */
export const normPart = (s: string): string => s.toUpperCase().replace(/µ/g, 'U').replace(/[^A-Z0-9]/g, '');

/** Whether a page's text says it is not `part` (`Distinct from: NJM4580 (why)`). */
export const saysDistinct = (text: string | null, part: string): boolean =>
  text !== null && [...text.matchAll(/^distinct from:\s*(.+)$/gim)].some((m) => (m[1] ?? '').split(/[,;]/).some((s) => normPart(s.replace(/\(.*$/, '')) === normPart(part)));

/** A factory bank's own bytes (a sysex dump), which stay in the archive (KWB-445). */
export const isBank = (path: string): boolean => /\.syx$/i.test(path);
