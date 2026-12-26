// program-named: when a program writes a path the reader cannot work out, every path-like literal it names (less the ones it only
// reads) is a write of unknown content, so the path-based hooks still judge it (program-writes.mts). A bare word that is no file there is no path (KWB-430).
import type { ProgramWrite } from './program-writes.mts';

const PATH_LIKE = /^[~\w.@+\-/]+$/;
// a literal with no letter ("/15", "3/4") is a number or a ratio, never a file a program writes (KWB-next, supernova2_monitor WB-46)
const NOT_A_PATH = /^[-.]+$|^-|^\d+(\.\d+)*$|^[^A-Za-z]*$/;
const HAS_EXTENSION = /\.[A-Za-z][A-Za-z0-9]{0,7}$/;
const MAX_LITERAL = 300;

// a literal a text is searched for names no file: `'x.h' not in s`, `s.endswith('x.h')`, `s.includes('x.h')` (KWB-409)
const IN_TEST = /\x01(\d+)\x02\s+(?:not\s+)?in\b/g;
const SEARCH_CALL = /\.(?:includes|startsWith|endsWith|startswith|endswith|indexOf|find|rfind|index|count)\s*\(\s*\x01(\d+)\x02/g;

/** The indexes of the literals a program only searches a text for, from its scanned code (literals as \x01n\x02). */
export function searchedLiterals(code: string): Set<number> {
  return new Set([...code.matchAll(IN_TEST), ...code.matchAll(SEARCH_CALL)].map((m) => Number(m[1])));
}

/** The writes of unknown content for each path-like literal not already written or read, added to `out`. `feeding`: the literals that
 *  feed the unresolved paths (program-flow.mts, KWB-517); null is every literal. */
export function addNamedWrites(
  out: ProgramWrite[],
  lits: ReadonlyArray<string | null>,
  at: (path: string) => string,
  reads: ReadonlySet<string>,
  readText: (path: string) => string | null = () => null,
  searched: ReadonlySet<number> = new Set(),
  feeding: ReadonlySet<number> | null = null,
): void {
  const named = new Set(out.map((w) => w.path));
  for (const [i, l] of lits.entries()) {
    if (l === null || searched.has(i) || (feeding !== null && !feeding.has(i)) || l.length > MAX_LITERAL || !PATH_LIKE.test(l) || NOT_A_PATH.test(l) || !(l.includes('/') || HAS_EXTENSION.test(l))) continue;
    const p = at(l);
    // a bare word (no folder in it) is a path only where the file is there: elsewhere it is text that merely contains a filename, say a
    // replace() pattern, and it names no new file (KWB-430)
    if (!l.includes('/') && readText(p) === null) continue;
    if (!named.has(p) && !reads.has(p)) { named.add(p); out.push({ path: p, op: 'write', content: null, named: true }); }
  }
}
