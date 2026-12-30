// The base worktree (KWB-586): one per compiled project, on the trunk, kept built and never deleted or switched. Named in
// layout.json guards.git.baseWorktree, which `init` and `update` write when they make it.
//   worktree base    make it if missing, move it to the trunk when it holds nothing of its own, and build what it has built before
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { buildTrees } from '../packs/base/hooks/lib/built.mts';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';
import { baseTree, poolConfig } from '../packs/base/hooks/lib/reuse-pool.mts';
import { trunkOf } from '../packs/base/hooks/lib/trunk.mts';
import type { Logger } from '../packs/base/hooks/lib/types.d.mts';
import { checkoutOf } from './kit-link.mts';
import { linkReferences, mainCheckout } from './kit-worktree.mts';

const git = (cwd: string, args: readonly string[]) => gitRun([...args], { cwd, env: process.env, timeoutMs: 120_000 });

function record(checkout: string, name: string): void {
  const file = join(checkout, '.claude', 'layout.json');
  if (!existsSync(file)) return;
  const layout = JSON.parse(readFileSync(file, 'utf8')) as { guards?: { git?: Record<string, unknown> } };
  if (layout.guards?.git?.['baseWorktree'] !== undefined) return;
  layout.guards = { ...layout.guards, git: { ...layout.guards?.git, baseWorktree: name } };
  writeFileSync(file, `${JSON.stringify(layout, null, 2)}\n`);
}

/** Makes the base worktree when the project is compiled (a CMakeLists.txt at its root), has a commit and has none. Says what it did. */
export function ensureBase(dir: string, log: Logger): string | null {
  if (!existsSync(join(dir, 'CMakeLists.txt')) || !git(dir, ['rev-parse', '--verify', '-q', 'HEAD']).ok) return null;
  const main = mainCheckout(dir);
  const tree = baseTree(main);
  record(checkoutOf(dir), poolConfig(main).base);   // the checkout the command runs in, never another (KWB-588)
  if (existsSync(tree)) return tree;
  const trunk = trunkOf(main, process.env).name;
  const from = [`origin/${trunk}`, trunk].find((r) => git(main, ['rev-parse', '--verify', '-q', `${r}^{commit}`]).ok) ?? 'HEAD';
  const made = git(main, ['worktree', 'add', '--detach', tree, from]);
  if (!made.ok) { log(`the base worktree was not made: ${made.stderr.trim()}`); return null; }
  linkReferences(main, tree);
  log(`${relative(main, tree)}: the base worktree, on ${from} (kept built, never deleted: layout.json guards.git.baseWorktree). Build it once; \`kit.mjs worktree base\` keeps it current`);
  return tree;
}

/** `worktree base`: the base made or brought to the trunk, then an incremental build of each CMake folder it has built. */
export function refreshBase(dir: string, log: Logger): number {
  const main = mainCheckout(dir);
  const tree = ensureBase(dir, log);
  if (tree === null) throw new Error('no base worktree: the project needs a commit and a CMakeLists.txt at its root');
  const trunk = `origin/${trunkOf(main, process.env).name}`;
  if (git(tree, ['status', '--porcelain', '--untracked-files=no']).stdout.trim()) throw new Error(`the base worktree holds changes: it stays on the trunk, so move them out of ${tree}`);
  if (git(main, ['rev-parse', '--verify', '-q', trunk]).ok && !git(tree, ['checkout', '-q', '--detach', trunk]).ok) throw new Error(`the base worktree could not move to ${trunk}`);
  const built = buildTrees(tree);
  if (!built.length) log(`${relative(main, tree)} is on the trunk and has no build yet: configure and build it once, as the project builds`);
  for (const folder of built) {
    const r = spawnSync('cmake', ['--build', folder], { cwd: tree, stdio: 'inherit' });
    if (r.status !== 0) return r.status ?? 1;
  }
  return 0;
}
