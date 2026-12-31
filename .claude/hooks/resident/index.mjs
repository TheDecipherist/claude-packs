// resident/index: the repetition indexes, kept on one thread of their own (resident/index-thread, `indexThread`; they were on the daemon's
// main thread, review-2-go 2.5, until a rebuild after each write held every worker's reply behind it). A worker never holds one and never gets
// one: it asks by message which files hold any of the keys it names (a statement's hash, an element shape's `shape:<id>`, a definition's
// `def:<name>`; and `dup:<window hash>` of the duplicate index, resident/dup-windows.mts), and the answer is those files' entries only. The index is built when first asked and rebuilt, from the files' mtimes,
// after a tool call that may have written (a PostToolUse event marks it stale), so a write and a second write repeating it, served by
// another worker, see the first. A key is looked up in a map built with the index, not found by a walk of every file per question (KWB-201).
import { Worker } from 'node:worker_threads';
import { dupWindows } from './dup-windows.mjs';
import { defKey, namePieces, pieceKey, repoIndex, shapeKey } from '../lib/repo-index.mjs';
import { WORKER_HEAP } from './options.mjs';
const WRITES = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'Bash']);
/** Whether a PostToolUse event of this tool may have changed files. */
export const mayHaveWritten = (tool) => tool !== undefined && WRITES.has(tool);
/** key -> the files that hold it. */
function keysOf(index) {
    const by = new Map();
    for (const [file, entry] of Object.entries(index)) {
        const pieces = entry.defs.flatMap(([name]) => namePieces(name).map(pieceKey));
        const mine = new Set([...entry.st.map(([h]) => h), ...entry.shapes.map(([id]) => shapeKey(id)),
            ...entry.defs.map(([name]) => defKey(name)), ...pieces]);
        for (const key of mine) {
            const files = by.get(key);
            if (files)
                files.push(file);
            else
                by.set(key, [file]);
        }
    }
    return by;
}
export function residentIndex(root, layout, env = {}) {
    let warming = null;
    let builder = null;
    let built = null;
    let dirty = true;
    const fresh = () => {
        if (built === null || dirty) {
            const index = repoIndex(root, [], layout(), env);
            built = { index, keys: keysOf(index) };
            dirty = false;
        }
        return built;
    };
    const dup = dupWindows(root, layout, env);
    const repoOf = (wanted) => {
        const { index, keys } = fresh();
        const files = new Set(wanted.flatMap((k) => keys.get(k) ?? []));
        return [...files].flatMap((file) => { const e = index[file]; return e ? [{ file, st: e.st, shapes: e.shapes, defs: e.defs }] : []; });
    };
    return {
        // a question names either kind of key; the index it does not ask is not built for it
        candidates: (wanted) => [...(wanted.some((k) => !k.startsWith('dup:')) ? repoOf(wanted) : []), ...dup.find(wanted)],
        warming: () => warming,
        warm: (warmUrl) => {
            const data = { root, layout: layout() };
            warming = new Promise((done) => {
                const w = new Worker(warmUrl, { workerData: data, execArgv: [], resourceLimits: WORKER_HEAP }); // none of the parent's (a test's --import gives a worker a temp folder of its own)
                builder = w;
                const over = () => { builder = null; warming = null; done(); }; // built, or failed: the main thread builds what is missing itself
                w.once('message', () => void w.terminate());
                w.once('error', over);
                w.once('exit', over);
            });
        },
        close: () => { void builder?.terminate(); },
        stale: () => { dirty = true; dup.stale(); },
        size: () => (built === null ? 0 : Object.keys(built.index).length),
    };
}
/** Starts the index thread (`threadUrl`: resident/index-thread). A thread that fails or exits is replaced by the indexes built on the main
 *  thread, as before it existed, and every ask still waiting is answered from those: an ask is never answered with nothing. */
export function indexThread(root, layout, threadUrl, env = {}) {
    const waiting = new Map();
    let next = 0;
    let closing = false;
    let local = null;
    const fallBack = () => {
        if (closing || local !== null)
            return;
        local = residentIndex(root, layout, env);
        for (const { keys, done } of waiting.values())
            done(local.candidates(keys));
        waiting.clear();
    };
    const thread = new Worker(threadUrl, { workerData: { root, env }, execArgv: [], resourceLimits: WORKER_HEAP });
    thread.on('message', (m) => { waiting.get(m.id)?.done(m.files); waiting.delete(m.id); });
    thread.on('error', fallBack);
    thread.on('exit', fallBack);
    return {
        candidates: (keys) => new Promise((done) => {
            if (local !== null) {
                done(local.candidates(keys));
                return;
            }
            next += 1;
            waiting.set(next, { keys, done });
            thread.postMessage({ type: 'ask', id: next, keys });
        }),
        stale: () => { if (local !== null)
            local.stale();
        else
            thread.postMessage({ type: 'stale' }); },
        close: async () => { closing = true; local?.close(); await thread.terminate(); },
    };
}
