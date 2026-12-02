// kit: the project's own claude-packs, run from any folder of the project. A worktree under .claude/worktrees/ has its own
// package.json and no node_modules, so `npx --no-install @thedecipherist/claude-packs` failed there (KWB-359, vsynthgt KF-260:
// "npx canceled due to missing packages"); this walks up from where it runs to the first node_modules/.bin/claude-packs, the
// main checkout's for a worktree, and runs it with the same arguments.
//   node .claude/tools/kit.mjs <claude-packs arguments>     e.g. node .claude/tools/kit.mjs logs refusals --open
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { isMain } from '../hooks/lib/hook-log.mjs';
import { parseJson } from '../hooks/lib/json.mjs';
const NOT_FOUND = 2;
const KIT_NAME = '@thedecipherist/claude-packs';
/** The kit's own checkout (or a worktree of it): its package.json names the kit, and its bin is the kit itself (KWB-367). */
function ownBin(dir) {
    const pkg = join(dir, 'package.json');
    const bin = join(dir, 'bin', 'claude-packs.mjs');
    if (!existsSync(pkg) || !existsSync(bin))
        return null;
    return parseJson(readFileSync(pkg, 'utf8'))?.name === KIT_NAME ? bin : null;
}
/** The first claude-packs at or above `from`: a node_modules bin, or the kit's own checkout's bin; null when there is none. */
export function kitBin(from) {
    for (let dir = resolve(from);; dir = dirname(dir)) {
        const bin = join(dir, 'node_modules', '.bin', 'claude-packs');
        if (existsSync(bin))
            return bin;
        const own = ownBin(dir);
        if (own)
            return own;
        if (dirname(dir) === dir)
            return null;
    }
}
function main(args) {
    const bin = kitBin(process.cwd());
    if (!bin) {
        console.error(`kit: no node_modules/.bin/claude-packs at or above ${process.cwd()}. Install the kit in the project's main checkout ` +
            '(npm install --save-dev @thedecipherist/claude-packs), then run this again.');
        return NOT_FOUND;
    }
    const r = bin.endsWith('.mjs') ? spawnSync(process.execPath, [bin, ...args], { stdio: 'inherit' }) : spawnSync(bin, [...args], { stdio: 'inherit' });
    return r.status ?? 1;
}
if (isMain(import.meta.url))
    process.exitCode = main(process.argv.slice(2));
