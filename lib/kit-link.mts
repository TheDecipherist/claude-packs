// An install made from a kit checkout leaves the project depending on a published kit it was not made with: bandwarp's package.json
// pinned ^1.7.1, node_modules held 1.9.0, and the lock said 2.0.0-dev, so every kit command and the status line ran 1.9.0 (KWB-383,
// bandwarp WB-1095). From a checkout, `update` and `init` link the project's dependency on the kit to that checkout, so the two cannot
// drift: package.json names it as `file:<path>` relative to the PROJECT root (never to a worktree, which `npm install` from
// .claude/worktrees/<w> wrote as file:../../../../claude-packs), and node_modules links to it the way npm would.
//   projectRoot(dir)               the project's own root: a worktree under .claude/worktrees/<name> is judged by its main checkout
//   checkoutOf(dir)                the checkout a command runs in: package.json is written there, never in another (KWB-588);
//                                  node_modules is the root's, the only one, and git tracks none of it
//   linkedRefusal(dir, kitRoot)    why this checkout, which the project links to, is none to install from (KWB-544)
//   linkKit(dir, kitRoot, log)     the link made where the project already depends on the kit; the lines it said
import { existsSync, lstatSync, mkdirSync, readlinkSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { isRecord, readJson, writeJson } from '../packs/base/hooks/lib/json.mts';
import { linkedKit } from '../packs/base/hooks/lib/kit-fresh-linked.mts';
import { folderGit, unfitKit } from '../packs/base/hooks/lib/kit-link-fit.mts';
import { KIT } from '../packs/base/hooks/lib/kit-version.mts';
import type { Logger } from '../packs/base/hooks/lib/types.d.mts';
import { isSourceCheckout } from './build-fresh.mts';

const WORKTREES = `${sep}.claude${sep}worktrees${sep}`;
const DEPENDENCY_FIELDS = ['devDependencies', 'dependencies'] as const;

/** The project's own root: `dir` itself, or for a folder under `.claude/worktrees/<name>` the checkout that holds them. */
export function projectRoot(dir: string): string {
  const full = resolve(dir);
  const at = full.indexOf(WORKTREES);
  return at === -1 ? full : full.slice(0, at);
}

/** The checkout `dir` is in: the worktree under `.claude/worktrees/<name>` holding it, else `dir`. What an install writes of the
 *  project's own files goes there, never into another checkout (KWB-588). */
export function checkoutOf(dir: string): string {
  const full = resolve(dir);
  const at = full.indexOf(WORKTREES);
  if (at === -1) return full;
  const name = full.slice(at + WORKTREES.length).split(sep)[0] ?? '';
  return full.slice(0, at + WORKTREES.length + name.length);
}

const linksTo = (link: string, target: string): boolean => {
  try { return lstatSync(link).isSymbolicLink() && resolve(dirname(link), readlinkSync(link)) === target; } catch { return false; }
};

function pointAt(link: string, target: string): boolean {
  if (linksTo(link, target)) return false;
  mkdirSync(dirname(link), { recursive: true });
  rmSync(link, { recursive: true, force: true });
  symlinkSync(relative(dirname(link), target), link, 'dir');
  return true;
}

/** Why an install from `kitRoot` into the project is refused: the project links to that checkout and it is not fit (KWB-544). */
export function linkedRefusal(dir: string, kitRoot: string): string | null {
  const linked = linkedKit(projectRoot(dir));
  return linked === null || realpathSync(linked) !== realpathSync(kitRoot) ? null : unfitKit(linked, folderGit(process.env));
}

/** Links the project's dependency on the kit to `kitRoot`, when `kitRoot` is a source checkout and the project already depends on the
 *  kit (a project that never installed it from npm is left alone). Returns what it did, in lines. */
export function linkKit(dir: string, kitRoot: string, log: Logger = console.log): string[] {
  const root = projectRoot(dir);
  const kit = resolve(kitRoot);
  const packageFile = join(checkoutOf(dir), 'package.json');   // the checkout's own; the path in it stays relative to the root
  const pkg = existsSync(packageFile) ? readJson<Record<string, unknown>>(packageFile) : null;
  if (pkg === null || root === kit || !isSourceCheckout(kit)) return [];
  const field = DEPENDENCY_FIELDS.find((f) => isRecord(pkg[f]) && KIT in pkg[f]);
  const installed = join(root, 'node_modules', KIT);
  if (field === undefined && !existsSync(installed)) return [];
  const said: string[] = [];
  const wanted = `file:${relative(root, kit).split(sep).join('/')}`;
  const section = isRecord(pkg[field ?? 'devDependencies']) ? pkg[field ?? 'devDependencies'] : {};
  if (isRecord(section) && section[KIT] !== wanted) {
    section[KIT] = wanted;
    pkg[field ?? 'devDependencies'] = section;
    if (!writeJson(packageFile, pkg, { pretty: true })) throw new Error(`${packageFile} could not be written`);
    said.push(`  package.json: ${KIT} is ${wanted} (this checkout, relative to the project root); run \`npm install\` to bring package-lock.json to it`);
  }
  const bin = join(root, 'node_modules', '.bin', 'claude-packs');
  if (pointAt(installed, kit)) said.push(`  node_modules/${KIT}: linked to ${kit}`);
  if (pointAt(bin, join(kit, 'bin', 'claude-packs.mjs'))) said.push('  node_modules/.bin/claude-packs: linked to the checkout\'s bin');
  for (const line of said) log(line);
  return said;
}
