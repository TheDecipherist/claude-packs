// waits: the one shape every language's reader of waits shares (independent-work-runs-at-once, KWB-689). A reader parses a
// file and returns its candidate waits: work started one item after another, or two calls in a row, where nothing the second
// does depends on the first. The marker that says a wait is deliberate is read here, the same in every language: a comment
// `in turn: <why>` on the wait's line or the line above it (`//`, `#`, `/*` or `--`, whichever the language comments with).
// A new language is one reader (waits-readers.mts), never a new hook.
import type { Env } from './types.d.mts';

/** What a wait is: an await or blocking call in a loop over items, two in a row, a test that never runs beside the others,
 *  or a command that runs its work one at a time. */
export type WaitKind = 'loop' | 'row' | 'test' | 'command';

/** One candidate wait: its kind, its 1-based line, and the form that runs it at once. */
export interface Wait { kind: WaitKind; line: number; fix: string }

/** A language's reader: the extensions it reads, and its waits for each source given; null when the language's parser is not
 *  on this machine (that language is then not judged here, and the scan says so). */
export interface WaitReader {
  name: string;
  exts: readonly string[];
  read: (sources: readonly string[], env: Env) => Wait[][] | null;
}

/** A candidate wait as a reader finds it, before the form that fixes it is added: its kind and line. */
export interface Found { kind: WaitKind; line: number }

const MARKER = /(?:\/\/|#|\/\*|--)\s*in turn:\s*\S/;

/** Whether the wait carries its `in turn: <why>` on its own line or the line above. */
export function marked(src: string, w: Wait): boolean {
  const lines = src.split('\n');
  return [w.line - 1, w.line - 2].some((i) => MARKER.test(lines[i] ?? ''));
}

/** Whether a command says, anywhere, why it runs its work in turn. */
export const commandMarked = (command: string): boolean => MARKER.test(command);

/** The waits a source holds with no marker. */
export const openWaits = (src: string, waits: readonly Wait[]): Wait[] => waits.filter((w) => !marked(src, w));

const keyOf = (src: string, w: Wait): string => `${w.kind}\u0000${(src.split('\n')[w.line - 1] ?? '').trim()}`;

/** The open waits a write adds: those of the text after it whose kind and line text the text before held fewer times. */
export function addedWaits(before: string, beforeWaits: readonly Wait[], after: string, afterWaits: readonly Wait[]): Wait[] {
  const had = new Map<string, number>();
  for (const w of openWaits(before, beforeWaits)) had.set(keyOf(before, w), (had.get(keyOf(before, w)) ?? 0) + 1);
  return openWaits(after, afterWaits).filter((w) => {
    const k = keyOf(after, w);
    const n = had.get(k) ?? 0;
    if (n > 0) had.set(k, n - 1);
    return n === 0;
  });
}

/** Each wait as the line a refusal or the scan prints. */
export const waitLines = (src: string, waits: readonly Wait[]): string[] =>
  waits.map((w) => `  line ${w.line} (${w.kind}): ${(src.split('\n')[w.line - 1] ?? '').trim().slice(0, 100)}\n    ${w.fix}`);

/** A reader's found waits, each with its language's form for the kind. */
export const withFix = (found: readonly Found[], fixes: Readonly<Record<WaitKind, string>>): Wait[] =>
  found.map((f) => ({ ...f, fix: fixes[f.kind] }));
