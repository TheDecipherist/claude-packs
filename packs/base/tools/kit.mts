// kit: the project's own claude-packs, run from any folder of the project. A worktree under .claude/worktrees/ has its own
// package.json and no node_modules, so `npx --no-install @thedecipherist/claude-packs` failed there (KWB-359, vsynthgt KF-260:
// "npx canceled due to missing packages"); this walks up from where it runs to the first node_modules/.bin/claude-packs, the
// main checkout's for a worktree, and runs it with the same arguments.
//   node .claude/tools/kit.mjs <claude-packs arguments>     e.g. node .claude/tools/kit.mjs logs refusals --open
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { isMain } from '../hooks/lib/hook-log.mts';
import { parseJson } from '../hooks/lib/json.mts';
import { compareVersions } from '../hooks/lib/kit-fresh-look.mts';
import { folderGit, linkedUnfit } from '../hooks/lib/kit-link-fit.mts';
import { KIT, lockVersion, packageVersion } from '../hooks/lib/kit-version.mts';

const NOT_FOUND = 2;
const KIT_NAME = KIT;
// the commands that bring a project to a newer kit: a kit newer than the lock is what they are for
const UPGRADES = new Set(['update', 'update-all']);
// the commands that touch only the project's logs (read, mark, clear): a kit that differs from the lock is no reason to refuse them, since a refusal
// found under the mismatch could otherwise never be judged (KWB-473, vsynthgt KF-1673)
const LOGS_ONLY = new Set(['logs']);

/** The kit's own checkout (or a worktree of it): its package.json names the kit, and its bin is the kit itself (KWB-367). */
function ownBin(dir: string): string | null {
  const pkg = join(dir, 'package.json');
  const bin = join(dir, 'bin', 'claude-packs.mjs');
  if (!existsSync(pkg) || !existsSync(bin)) return null;
  return parseJson<{ name?: unknown }>(readFileSync(pkg, 'utf8'))?.name === KIT_NAME ? bin : null;
}

/** The first claude-packs at or above `from`: a node_modules bin, or the kit's own checkout's bin; null when there is none. */
export function kitBin(from: string): string | null {
  for (let dir = resolve(from); ; dir = dirname(dir)) {
    const bin = join(dir, 'node_modules', '.bin', 'claude-packs');
    if (existsSync(bin)) return bin;
    const own = ownBin(dir);
    if (own) return own;
    if (dirname(dir) === dir) return null;
  }
}

/** The nearest folder at or above `from` with a kit lock (a worktree has its own copy of the project's). */
function lockRoot(from: string): string | null {
  for (let dir = resolve(from); ; dir = dirname(dir)) {
    if (lockVersion(dir) !== null) return dir;
    if (dirname(dir) === dir) return null;
  }
}

/** The two versions a command is judged by, when they differ: the node_modules kit `bin` belongs to and the lock's above `from`. */
function mismatch(bin: string, from: string): { modules: string; have: string; want: string; root: string | null } | null {
  if (bin.endsWith('.mjs')) return null;   // the kit's own checkout runs itself
  const modules = dirname(dirname(bin));
  const have = packageVersion(dirname(modules));
  const root = lockRoot(from);
  const want = root === null ? null : lockVersion(root);
  return have === null || want === null || have === want ? null : { modules, have, want, root };
}

/** KWB-548 (vsynthgt KF-1810): what to say when `args` make or link a worktree under a kit newer than the lock. That is the state
 *  after every release, the update that follows is run in a worktree, and neither command writes a kit file; null otherwise. */
export function updateDue(bin: string, from: string, args: readonly string[]): string | null {
  const m = mismatch(bin, from);
  if (m === null || args[0] !== 'worktree' || !['add', 'link'].includes(args[1] ?? '') || compareVersions(m.have, m.want) <= 0) return null;
  return `kit: ${m.modules} holds ${KIT} ${m.have} and this project is installed with kit ${m.want}: an update is due ` +
    `(\`node .claude/tools/kit.mjs update\`). Running \`worktree ${args[1]}\`: it is how the update starts, and writes no kit file.`;
}

/** Why `bin`, a node_modules claude-packs, is not the kit this project is installed with (the lock's "kit"), or null when it is (KWB-383,
 *  bandwarp WB-1095: the lock said 2.0.0-dev, node_modules held 1.9.0, and every kit command and the status line ran 1.9.0). A kit newer
 *  than the lock is allowed to `update`, which is how a project moves to it. */
export function wrongKit(bin: string, from: string, args: readonly string[]): string | null {
  const m = mismatch(bin, from);
  if (m === null) return null;
  const { modules, have, want, root } = m;
  if (UPGRADES.has(args[0] ?? '') && compareVersions(have, want) >= 0) return null;
  return `kit: ${modules} holds ${KIT} ${have}, but ${join(root ?? from, '.claude', 'claude-packs.lock.json')} says this project is installed with kit ${want}, so this command did not run. ` +
    `Relink it: \`npm install --save-dev ${KIT}@${want}\` for a published version, or, for a kit checkout, \`npm install --save-dev file:<path to the checkout, relative to ${root ?? from}>\` ` +
    '(or update from that checkout, which links it). A newer kit is taken with `node .claude/tools/kit.mjs update`.';
}

function main(args: readonly string[]): number {
  const bin = kitBin(process.cwd());
  if (!bin) {
    console.error(`kit: no node_modules/.bin/claude-packs at or above ${process.cwd()}. Install the kit in the project's main checkout ` +
      '(npm install --save-dev @thedecipherist/claude-packs), then run this again.');
    return NOT_FOUND;
  }
  const due = updateDue(bin, process.cwd(), args);
  if (due !== null) console.error(due);
  const wrong = due === null ? wrongKit(bin, process.cwd(), args) : null;
  if (wrong !== null && LOGS_ONLY.has(args[0] ?? '')) {
    console.error(`${wrong.replace(', so this command did not run.', '.')} Running \`${args[0]}\` anyway: it touches only the logs.`);
  } else if (wrong !== null) {
    console.error(wrong);
    return NOT_FOUND;
  }
  // KWB-544: a checkout on an old branch runs its own old installer, so the judgement of it is made here, in the project's copy
  const unfit = UPGRADES.has(args[0] ?? '') && !bin.endsWith('.mjs') ? linkedUnfit(dirname(dirname(dirname(bin))), folderGit(process.env)) : null;
  if (unfit !== null) {
    console.error(`kit: ${unfit}`);
    return NOT_FOUND;
  }
  const r = bin.endsWith('.mjs') ? spawnSync(process.execPath, [bin, ...args], { stdio: 'inherit' }) : spawnSync(bin, [...args], { stdio: 'inherit' });
  return r.status ?? 1;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
