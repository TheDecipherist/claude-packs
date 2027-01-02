// The kit version a project runs (KWB-162): its installed package's own package.json, never the lock's note of the last install
// (a packed build installed with --no-save leaves the lock behind); the lock only where no package is installed. One reader for
// the status line and kit-fresh.
//   KIT                    the package's name
//   packageVersion(dir)    node_modules/@thedecipherist/claude-packs/package.json's version under dir, or null
//   lockVersion(dir)       .claude/claude-packs.lock.json's "kit" under dir, or null
//   runningKit(dir)        the first of the two
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { readJson } from './json.mts';
import type { Lock } from './types.d.mts';

export const KIT = '@thedecipherist/claude-packs';
/** The two commands the kit's files name it by: where the project has its own copy, and where npx fetches it. */
export const KIT_FORMS = [`npx --no-install ${KIT}`, `npx ${KIT}`] as const;

/** The fields of a package.json this module reads; the file is outside data, so each is narrowed. */
interface PackageFields { name?: unknown; version?: unknown }

const versionOf = (file: string): string | null => {
  const p = readJson<PackageFields>(file);
  return p?.name === KIT && typeof p.version === 'string' ? p.version : null;
};
export const packageVersion = (dir: string | null | undefined): string | null => (dir ? versionOf(join(dir, 'node_modules', '@thedecipherist', 'claude-packs', 'package.json')) : null);
export const checkoutVersion = (dir: string | null | undefined): string | null => (dir ? versionOf(join(dir, 'package.json')) : null);
export const lockVersion = (dir: string | null | undefined): string | null => {
  const v: unknown = dir ? readJson<Partial<Lock>>(join(dir, '.claude', 'claude-packs.lock.json'))?.kit : null;
  return typeof v === 'string' ? v : null;
};
export const runningKit = (dir: string | null | undefined): string | null => packageVersion(dir) ?? lockVersion(dir);

const PACKAGE_AT = (dir: string): string => join(dir, 'node_modules', '@thedecipherist', 'claude-packs', 'package.json');
/** The files `kitVersion` (tools/statusline) reads for an install folder and a project folder, so a caller can tell when one moved. */
export const versionFiles = (install: string, project: string | null | undefined): string[] => [
  PACKAGE_AT(install), ...(project ? [PACKAGE_AT(project), join(project, 'package.json'), join(project, '.claude', 'claude-packs.lock.json')] : []),
  join(install, '.claude', 'claude-packs.lock.json'), join(install, '..', 'package.json'),
];
/** A key of the files' stat (mtime, inode, size, each one's absence): the stat follows a link, so a repointed link changes it too. */
export const statKey = (files: readonly string[]): string => files.map((file) => {
  try { const s = statSync(file); return `${s.mtimeMs}:${s.ino}:${s.size}`; } catch { return '-'; }
}).join('|');
