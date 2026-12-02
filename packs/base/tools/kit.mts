// kit: the project's own claude-packs, run from any folder of the project. A worktree under .claude/worktrees/ has its own
// package.json and no node_modules, so `npx --no-install @thedecipherist/claude-packs` failed there (KWB-359, vsynthgt KF-260:
// "npx canceled due to missing packages"); this walks up from where it runs to the first node_modules/.bin/claude-packs, the
// main checkout's for a worktree, and runs it with the same arguments.
//   node .claude/tools/kit.mjs <claude-packs arguments>     e.g. node .claude/tools/kit.mjs logs refusals --open
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { isMain } from '../hooks/lib/hook-log.mts';

const NOT_FOUND = 2;

/** The first claude-packs bin in a node_modules at or above `from`, or null. */
export function kitBin(from: string): string | null {
  for (let dir = resolve(from); ; dir = dirname(dir)) {
    const bin = join(dir, 'node_modules', '.bin', 'claude-packs');
    if (existsSync(bin)) return bin;
    if (dirname(dir) === dir) return null;
  }
}

function main(args: readonly string[]): number {
  const bin = kitBin(process.cwd());
  if (!bin) {
    console.error(`kit: no node_modules/.bin/claude-packs at or above ${process.cwd()}. Install the kit in the project's main checkout ` +
      '(npm install --save-dev @thedecipherist/claude-packs), then run this again.');
    return NOT_FOUND;
  }
  const r = spawnSync(bin, [...args], { stdio: 'inherit' });
  return r.status ?? 1;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
