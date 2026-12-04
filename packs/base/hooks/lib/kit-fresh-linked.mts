// A project linked to a kit checkout (`"@thedecipherist/claude-packs": "file:../claude-packs"`) runs the hooks its last `update`
// copied, while the checkout moves on under the same version label (KWB-398: vsynthgt ran a look-gate from before the census, so a
// report with no census landed, and kit-fresh, which compares versions, saw `2.0.0-dev` on both sides). The lock keeps the commit
// the checkout was at when it installed (`kitCommit`, lib/sync.mts); here that commit is compared with the checkout's HEAD now.
//   linkedKit(root) -> the linked checkout's folder, or null (an npm install, or no kit)
//   linkedVerdict(root, { git, unattended }) -> { say, block } | null
import { existsSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { readJson } from './json.mts';
import { KIT } from './kit-version.mts';
import type { Lock } from './types.d.mts';

/** git in a folder: what came out, or null when it failed. Planted by a selftest. */
export type FolderGit = (dir: string, ...args: string[]) => string | null;

interface PackageDeps { dependencies?: Record<string, unknown>; devDependencies?: Record<string, unknown> }

/** The kit checkout a project links to: its installed package's real folder, else the `file:` spec read from the project. */
export function linkedKit(root: string): string | null {
  const pkg = readJson<PackageDeps>(join(root, 'package.json'));
  const spec = pkg?.devDependencies?.[KIT] ?? pkg?.dependencies?.[KIT];
  if (typeof spec !== 'string' || !spec.startsWith('file:')) return null;
  const installed = join(root, 'node_modules', '@thedecipherist', 'claude-packs');
  const dir = existsSync(installed) ? realpathSync(installed) : resolve(root, spec.slice('file:'.length));
  return existsSync(join(dir, 'package.json')) ? dir : null;
}

/** What to say when the linked checkout has moved since this project's last update, and whether a run with nobody there stops. */
export function linkedVerdict(root: string, { git, unattended }: { git: FolderGit; unattended: boolean }): { say: string; block: boolean } | null {
  const kit = linkedKit(root);
  if (!kit) return null;
  const head = git(kit, 'rev-parse', 'HEAD')?.trim();
  if (!head) return null;   // not a git checkout: nothing to compare
  const took = readJson<Partial<Lock>>(join(root, '.claude', 'claude-packs.lock.json'))?.kitCommit;
  if (took === head) return null;
  const say = `kit-fresh: this project is linked to the kit checkout at ${kit} (now ${head.slice(0, 8)}), but its hooks are from ` +
    `${typeof took === 'string' ? took.slice(0, 8) : 'an update that kept no commit'}: the laws it runs are older than the kit's. ` +
    'On a branch, run `npx --no-install @thedecipherist/claude-packs update`, commit .claude/ by name, and land it.';
  return unattended ? { say: `${say} Nobody is there, so this run does not start until it is updated.`, block: true } : { say, block: false };
}
