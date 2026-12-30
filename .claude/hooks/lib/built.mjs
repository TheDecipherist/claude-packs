// built: which folders of a worktree hold a build (KWB-585). Read by the idle-worktree survey, the reuse pool and `prune-builds`.
//   buildTrees(worktree)     the CMake build trees under out/ and build/
//   builtFolders(worktree)   the folders under out/ and build/ holding build.ninja or a Makefile, and objects
import { existsSync, lstatSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
const ROOTS = ['out', 'build'];
const KEPT = 'build/evidence'; // write-once proofs: never looked into
const DEPTH = 8;
/** The folders under a worktree's out/ and build/ that `is` accepts, not looked into further. Links are not followed. */
function folders(worktree, is) {
    const found = [];
    const walk = (dir, depth) => {
        if (relative(worktree, dir) === KEPT)
            return;
        if (is(dir)) {
            found.push(dir);
            return;
        }
        if (depth >= DEPTH)
            return;
        for (const entry of readdirSync(dir, { withFileTypes: true }))
            if (entry.isDirectory())
                walk(join(dir, entry.name), depth + 1);
    };
    for (const root of ROOTS) {
        const at = join(worktree, root);
        try {
            if (lstatSync(at).isDirectory())
                walk(at, 0);
        }
        catch { /* not there, or unreadable */ }
    }
    return found.sort();
}
export const buildTrees = (worktree) => folders(worktree, (dir) => existsSync(join(dir, 'CMakeCache.txt')));
function holdsObject(dir, depth = 0) {
    let entries;
    try {
        entries = readdirSync(dir, { withFileTypes: true });
    }
    catch {
        return false;
    }
    return entries.some((e) => (e.isFile() && /\.(o|obj)$/.test(e.name)) || (e.isDirectory() && depth < DEPTH && holdsObject(join(dir, e.name), depth + 1)));
}
export const builtFolders = (worktree) => folders(worktree, (dir) => existsSync(join(dir, 'build.ninja')) || existsSync(join(dir, 'Makefile'))).filter((dir) => holdsObject(dir));
