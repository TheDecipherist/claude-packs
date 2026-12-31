// resident/index: the repetition indexes, kept on one thread of their own (resident/index-thread, `indexThread`; they were on the daemon's
// main thread, review-2-go 2.5, until a rebuild after each write held every worker's reply behind it). A worker never holds one and never gets
// one: it asks by message which files hold any of the keys it names (a statement's hash, an element shape's `shape:<id>`, a definition's
// `def:<name>`; and `dup:<window hash>` of the duplicate index, resident/dup-windows.mts), and the answer is those files' entries only. The index is built when first asked and rebuilt, from the files' mtimes,
// after a tool call that may have written (a PostToolUse event marks it stale), so a write and a second write repeating it, served by
// another worker, see the first. A key is looked up in a map built with the index, not found by a walk of every file per question (KWB-201).
import { Worker } from 'node:worker_threads';
import { dupWindows } from './dup-windows.mts';
import { defKey, namePieces, pieceKey, repoIndex, shapeKey, type RepoIndex } from '../lib/repo-index.mts';
import type { FileStatements } from '../lib/near-copies.mts';
import { WORKER_HEAP } from './options.mts';
import type { WarmData } from './warm.mts';
import type { Layout } from '../lib/types.d.mts';

export interface ResidentIndex {
  /** The files that hold any of the keys (statement hashes, `shape:` ids, `def:` names), with their statements, shapes and definitions. */
  candidates: (keys: readonly string[]) => FileStatements[];
  /** The warm-up still running (a query waits for it), or null. */
  warming: () => Promise<void> | null;
  /** A tool call may have written: the next query reads the files' mtimes again. */
  stale: () => void;
  /** Builds both indexes in a worker thread of their own (`warmUrl`), so the first query reads them kept; the pool holds an ask meanwhile (`warming`), the main thread never blocked. */
  warm: (warmUrl: URL) => void;
  /** Ends the warm-up worker, if it still runs. */
  close: () => void;
  /** Files indexed now (0 before the first query). */
  size: () => number;
}

const WRITES = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'Bash']);
/** Whether a PostToolUse event of this tool may have changed files. */
export const mayHaveWritten = (tool: string | undefined): boolean => tool !== undefined && WRITES.has(tool);

/** key -> the files that hold it. */
function keysOf(index: RepoIndex): Map<string, string[]> {
  const by = new Map<string, string[]>();
  for (const [file, entry] of Object.entries(index)) {
    const pieces = entry.defs.flatMap(([name]) => namePieces(name).map(pieceKey));
    const mine = new Set<string>([...entry.st.map(([h]) => h), ...entry.shapes.map(([id]) => shapeKey(id)),
      ...entry.defs.map(([name]) => defKey(name)), ...pieces]);
    for (const key of mine) { const files = by.get(key); if (files) files.push(file); else by.set(key, [file]); }
  }
  return by;
}

export function residentIndex(root: string, layout: () => Layout, env: Readonly<Record<string, string | undefined>> = {}): ResidentIndex {
  let warming: Promise<void> | null = null;
  let builder: Worker | null = null;
  let built: { index: RepoIndex; keys: Map<string, string[]> } | null = null;
  let dirty = true;
  const fresh = (): { index: RepoIndex; keys: Map<string, string[]> } => {
    if (built === null || dirty) {
      const index = repoIndex(root, [], layout(), env);
      built = { index, keys: keysOf(index) };
      dirty = false;
    }
    return built;
  };
  const dup = dupWindows(root, layout, env);
  const repoOf = (wanted: readonly string[]): FileStatements[] => {
    const { index, keys } = fresh();
    const files = new Set(wanted.flatMap((k) => keys.get(k) ?? []));
    return [...files].flatMap((file) => { const e = index[file]; return e ? [{ file, st: e.st, shapes: e.shapes, defs: e.defs }] : []; });
  };
  return {
    // a question names either kind of key; the index it does not ask is not built for it
    candidates: (wanted) => [...(wanted.some((k) => !k.startsWith('dup:')) ? repoOf(wanted) : []), ...dup.find(wanted)],
    warming: () => warming,
    warm: (warmUrl) => {
      const data: WarmData = { root, layout: layout() };
      warming = new Promise<void>((done) => {
        const w = new Worker(warmUrl, { workerData: data, execArgv: [], resourceLimits: WORKER_HEAP }); // none of the parent's (a test's --import gives a worker a temp folder of its own)
        builder = w;
        const over = (): void => { builder = null; warming = null; done(); };   // built, or failed: the main thread builds what is missing itself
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

/** What the main thread says to the index thread: a write may have changed files, or an ask for the files holding these keys. */
export type IndexToThread = { type: 'stale' } | { type: 'ask'; id: number; keys: readonly string[] };
type IndexFromThread = { type: 'answer'; id: number; files: FileStatements[] };

/** The indexes as the daemon's main thread holds them: on their own thread, asked by message, so no rebuild blocks the main thread. */
export interface IndexThread {
  candidates: (keys: readonly string[]) => Promise<FileStatements[]>;
  stale: () => void;
  close: () => Promise<void>;
}

/** Starts the index thread (`threadUrl`: resident/index-thread). A thread that fails or exits is replaced by the indexes built on the main
 *  thread, as before it existed, and every ask still waiting is answered from those: an ask is never answered with nothing. */
export function indexThread(root: string, layout: () => Layout, threadUrl: URL, env: Readonly<Record<string, string | undefined>> = {}): IndexThread {
  const waiting = new Map<number, { keys: readonly string[]; done: (files: FileStatements[]) => void }>();
  let next = 0;
  let closing = false;
  let local: ResidentIndex | null = null;
  const fallBack = (): void => {
    if (closing || local !== null) return;
    local = residentIndex(root, layout, env);
    for (const { keys, done } of waiting.values()) done(local.candidates(keys));
    waiting.clear();
  };
  const thread = new Worker(threadUrl, { workerData: { root, env }, execArgv: [], resourceLimits: WORKER_HEAP });
  thread.on('message', (m: IndexFromThread) => { waiting.get(m.id)?.done(m.files); waiting.delete(m.id); });
  thread.on('error', fallBack);
  thread.on('exit', fallBack);
  return {
    candidates: (keys) => new Promise((done) => {
      if (local !== null) { done(local.candidates(keys)); return; }
      next += 1;
      waiting.set(next, { keys, done });
      thread.postMessage({ type: 'ask', id: next, keys } satisfies IndexToThread);
    }),
    stale: () => { if (local !== null) local.stale(); else thread.postMessage({ type: 'stale' } satisfies IndexToThread); },
    close: async () => { closing = true; local?.close(); await thread.terminate(); },
  };
}
