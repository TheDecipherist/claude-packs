// Tracks every file the packs installed, with its hash, so updates never overwrite a file
// The user changed and files removed from a pack are cleaned up.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256 } from '../packs/base/hooks/lib/hash.mts';
import { readJson, writeJson } from '../packs/base/hooks/lib/json.mts';
import type { Lock } from '../packs/base/hooks/lib/types.d.mts';

export const LOCK = 'claude-packs.lock.json';

/** The sha256 of a file's bytes: the hash the lock keeps per managed file. */
export const hashFile = (path: string): string => sha256(readFileSync(path));

/** The install lock of a project's `.claude` folder; an empty one when there is none. A lock that is not JSON throws: an
 *  install must not carry on, and write a new lock over what it could not read. */
export function readLock(claudeDir: string): Lock {
  const p = join(claudeDir, LOCK);
  if (!existsSync(p)) return { kit: '', packs: [], files: {} };
  const lock = readJson<Lock>(p);
  if (lock === null) throw new Error(`${p} is not valid JSON: fix it, or remove it and run init again`);
  return lock;
}

/** The lock written whole (a part file and a rename); a write the disk refuses throws. */
export function writeLock(claudeDir: string, lock: Partial<Lock>): void {
  if (!writeJson(join(claudeDir, LOCK), lock, { pretty: true })) throw new Error(`could not write ${join(claudeDir, LOCK)}`);
}

const RULE_FILE = /(^|[\\/])rules[\\/][^\\/]+\.md$/;
const GENERATED_PATHS = /^paths:\n(?: {2}- .*(?:\n|$))*/m;

/** A rule's text without what the kit generates: the `paths:` list under a `# concepts:` line, written from the layout on every
 *  install and rewritten as folders are added or merged, so a difference there is nobody's edit (KWB-545). Any other text as it is. */
export function unpathed(text: string): string {
  const head = text.match(/^---\n[\s\S]*?\n---/)?.[0];
  return head === undefined || !/^# concepts:/m.test(head) ? text : text.replace(head, head.replace(GENERATED_PATHS, ''));
}

/** The hash the lock keeps of a rule's own text, beside the file's: null for a file that is no rule. */
export const bodyHash = (path: string, rel: string): string | null => (RULE_FILE.test(rel) ? sha256(unpathed(readFileSync(path, 'utf8'))) : null);

/** A managed file is "modified" when it exists and no longer matches the hash we wrote; a rule, when its own text no longer does. */
export function isModified(projectDir: string, rel: string, lock: Lock): boolean {
  const abs = join(projectDir, rel);
  if (!existsSync(abs) || lock.files[rel] === undefined || hashFile(abs) === lock.files[rel]) return false;
  const body = lock.bodies?.[rel];
  return body === undefined || bodyHash(abs, rel) !== body;
}
