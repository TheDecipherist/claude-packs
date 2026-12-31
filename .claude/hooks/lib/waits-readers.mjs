// waits-readers: every language's reader of waits, and what a write adds (independent-work-runs-at-once, KWB-689). The law is
// one for every language; the readers are the languages it is checked in. A new language is one reader in READERS, with a
// sample in the hook's selftest (parallel-waits).
import { extname } from 'node:path';
import { goReader } from './waits-go.mjs';
import { jsReader } from './waits-js.mjs';
import { pyReader } from './waits-py.mjs';
import { shellReader } from './waits-shell.mjs';
import { addedWaits } from './waits.mjs';
export const READERS = [jsReader, pyReader, goReader, shellReader];
/** The reader of a file's language, or undefined when no reader reads it. */
export const readerOf = (rel) => READERS.find((r) => r.exts.includes(extname(rel)));
/** The open waits a write adds to a file: none when no reader reads it, or its reader's parser is not on this machine. */
export function writeAdds(rel, before, after, env) {
    const reader = readerOf(rel);
    if (reader === undefined || after === null)
        return [];
    const read = reader.read(before === null ? [after] : [before, after], env);
    if (read === null)
        return [];
    const [had, has] = before === null ? [[], read[0] ?? []] : [read[0] ?? [], read[1] ?? []];
    return addedWaits(before ?? '', had, after, has);
}
