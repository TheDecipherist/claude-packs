const MARKER = /(?:\/\/|#|\/\*|--)\s*in turn:\s*\S/;
/** Whether the wait carries its `in turn: <why>` on its own line or the line above. */
export function marked(src, w) {
    const lines = src.split('\n');
    return [w.line - 1, w.line - 2].some((i) => MARKER.test(lines[i] ?? ''));
}
/** Whether a command says, anywhere, why it runs its work in turn. */
export const commandMarked = (command) => MARKER.test(command);
/** The waits a source holds with no marker. */
export const openWaits = (src, waits) => waits.filter((w) => !marked(src, w));
const keyOf = (src, w) => `${w.kind}\u0000${(src.split('\n')[w.line - 1] ?? '').trim()}`;
/** The open waits a write adds: those of the text after it whose kind and line text the text before held fewer times. */
export function addedWaits(before, beforeWaits, after, afterWaits) {
    const had = new Map();
    for (const w of openWaits(before, beforeWaits))
        had.set(keyOf(before, w), (had.get(keyOf(before, w)) ?? 0) + 1);
    return openWaits(after, afterWaits).filter((w) => {
        const k = keyOf(after, w);
        const n = had.get(k) ?? 0;
        if (n > 0)
            had.set(k, n - 1);
        return n === 0;
    });
}
/** Each wait as the line a refusal or the scan prints. */
export const waitLines = (src, waits) => waits.map((w) => `  line ${w.line} (${w.kind}): ${(src.split('\n')[w.line - 1] ?? '').trim().slice(0, 100)}\n    ${w.fix}`);
/** A reader's found waits, each with its language's form for the kind. */
export const withFix = (found, fixes) => found.map((f) => ({ ...f, fix: fixes[f.kind] }));
