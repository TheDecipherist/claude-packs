// waits-readers: every language's reader of waits, and what a write adds (independent-work-runs-at-once, KWB-689). The law is
// one for every language; the readers are the languages it is checked in. A new language is one reader in READERS, with a
// sample in the hook's selftest (parallel-waits).
import { extname } from 'node:path';
import type { Env } from './types.d.mts';
import { goReader } from './waits-go.mts';
import { jsReader } from './waits-js.mts';
import { pyReader } from './waits-py.mts';
import { shellReader } from './waits-shell.mts';
import type { Wait, WaitReader } from './waits.mts';
import { addedWaits } from './waits.mts';

export const READERS: readonly WaitReader[] = [jsReader, pyReader, goReader, shellReader];

/** The reader of a file's language, or undefined when no reader reads it. */
export const readerOf = (rel: string): WaitReader | undefined => READERS.find((r) => r.exts.includes(extname(rel)));

/** The open waits a write adds to a file: none when no reader reads it, or its reader's parser is not on this machine. */
export function writeAdds(rel: string, before: string | null, after: string | null, env: Env): Wait[] {
  const reader = readerOf(rel);
  if (reader === undefined || after === null) return [];
  const read = reader.read(before === null ? [after] : [before, after], env);
  if (read === null) return [];
  const [had, has] = before === null ? [[], read[0] ?? []] : [read[0] ?? [], read[1] ?? []];
  return addedWaits(before ?? '', had, after, has);
}
