// Whether a linked kit checkout is one to update from (KWB-544): a project that names `file:../claude-packs` installs whatever that
// checkout holds. vsynthgt's sat on an old merged branch while the ship had moved only the main ref, and `update` installed 2.1.3
// over a newer kit without a word. Read by the project's own `.claude/tools/kit.mjs` (a stale checkout runs its own old installer,
// which cannot judge itself) and by the installer (lib/kit-link.mts).
//   unfitKit(kit, git) -> why not, with the fix | null        linkedUnfit(root, git) -> the same for the checkout a project links to
import { join } from 'node:path';
import { gitOut } from './git-run.mts';
import { readJson } from './json.mts';
import { linkedKit, type FolderGit } from './kit-fresh-linked.mts';
import { compareVersions } from './kit-fresh-look.mts';
import type { Env } from './types.d.mts';

/** git in a folder, under the environment the caller holds. */
export const folderGit = (env: Env): FolderGit => (dir, ...args) => gitOut(args, { cwd: dir, env });

const PUBLISHED = /^v\d+\.\d+\.\d+$/;

/** Null when `kit` is on its main (or at main's commit) and holds no older version than the newest tag, or is no git checkout with a
 *  main to judge by. */
export function unfitKit(kit: string, git: FolderGit): string | null {
  const head = git(kit, 'rev-parse', 'HEAD')?.trim();
  const main = git(kit, 'rev-parse', '--verify', '--quiet', 'refs/heads/main')?.trim();
  if (!head || !main) return null;
  const branch = git(kit, 'rev-parse', '--abbrev-ref', 'HEAD')?.trim() ?? 'HEAD';
  const have = readJson<{ version?: string }>(join(kit, 'package.json'))?.version ?? '';
  const newest = (git(kit, 'tag', '-l', 'v*') ?? '').split('\n').map((t) => t.trim()).filter((t) => PUBLISHED.test(t)).sort(compareVersions).at(-1);
  let why: string | null = null;
  if (branch !== 'main' && head !== main) why = `is on ${branch === 'HEAD' ? `a detached commit ${head.slice(0, 8)}` : branch}, not the kit's main`;
  else if (newest !== undefined && compareVersions(have, newest) < 0) why = `holds ${have}, older than the published ${newest.slice(1)}`;
  return why === null ? null : `the linked kit checkout at ${kit} ${why}, so nothing was installed from it (KWB-544). ` +
    `In ${kit}: \`git switch main\`, bring main to GitHub's, \`npm run build\`; then run this again.`;
}

/** The judgement of the checkout the project at `root` links to; null for an npm install. */
export function linkedUnfit(root: string, git: FolderGit): string | null {
  const kit = linkedKit(root);
  return kit === null ? null : unfitKit(kit, git);
}
