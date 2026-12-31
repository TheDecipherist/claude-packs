// recordings (KWB-641): captures and emulator runs that gates read live in ONE folder, outside the repo and every worktree, named
// by layout.json "recordings": "<absolute path, or ~/...>". A clean-up once took three worktrees' recorded runs out of out/scratch.
// The user: "Recordings should be saved and shared in like a recordings folder not in a build or worktree". No clean-up touches it.
//   recordingsOf(root, home) -> the folder | null      reaches(path, recordings) -> the path is in it, or holds it
import { isAbsolute, resolve } from 'node:path';
import { readLayout } from './layout.mjs';
import { real } from './project.mjs';
export function recordingsOf(root, home) {
    const named = readLayout(root).recordings;
    if (typeof named !== 'string' || !named.trim())
        return null;
    const path = named.trim().replace(/^~(?=\/|$)/, home ?? '~');
    return isAbsolute(path) ? resolve(path) : null;
}
const within = (child, parent) => child === parent || child.startsWith(`${parent}/`);
/** Whether removing `path` would take recordings: it lies in the folder, or the folder lies in it. */
export function reaches(path, recordings) {
    if (recordings === null)
        return false;
    const at = real(path);
    const kept = real(recordings);
    return within(at, kept) || within(kept, at);
}
