// clean (KWB-590): the one cleanup. Run bare it reports and deletes nothing: each worktree's build size, branch, whether it has
// landed, is idle, is the base or in the reuse pool; the scratch output, evidence copies, .pack-new files and the compiler cache;
// the largest build folder's targets. With --apply it deletes only what costs no build: the build folders of idle worktrees
// outside the pool (oldest first; never one another kept build reads from) and old scratch nothing names. A folder a tracked test
// or tool reads, one layout.json keeps and one holding committed evidence stay (lib/kept-caches.mts, KWB-598), each reported.
// An idle worktree has nothing uncommitted, nothing unpushed and no process in it (lib/idle-worktree.mts), and is judged again just before it goes.
//   claude-packs clean [--apply] [--force]     --force: clear although the compiler cache is nearly full
import { PLAIN_DAYS, archiveLogs, type Archived } from '../packs/base/hooks/lib/log-retention.mts';
import { existsSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { buildFolders, causeLines } from '../packs/base/hooks/lib/build-census.mts';
import { ccacheFigures } from '../packs/base/hooks/lib/ccache.mts';
import type { CacheFigures } from '../packs/base/hooks/lib/ccache.mts';
import { folderSizes, gigabytes, listWorktrees } from '../packs/base/hooks/lib/disk.mts';
import { readText } from '../packs/base/hooks/lib/files.mts';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';
import { running, whyBusy } from '../packs/base/hooks/lib/idle-worktree.mts';
import type { Running } from '../packs/base/hooks/lib/idle-worktree.mts';
import { cacheFinder } from '../packs/base/hooks/lib/kept-caches.mts';
import { readLayout, scratchFolder } from '../packs/base/hooks/lib/layout.mts';
import { baseTree, builtAt, diskConfig, reusePool } from '../packs/base/hooks/lib/reuse-pool.mts';
import { trunkOf } from '../packs/base/hooks/lib/trunk.mts';
import type { Logger } from '../packs/base/hooks/lib/types.d.mts';
import { oldScratch, removeScratch, scratchUnits } from './clean-scratch.mts';
import { clear, keptIn, saidKept, staying } from './kit-prune.mts';
import { mainCheckout } from './kit-worktree.mts';

const CACHE_FULL = 0.9;

export interface CleanOptions {
  apply?: boolean;
  force?: boolean;
  /** The clock, the machine's processes and the compiler cache: a test plants them. */
  now?: number;
  processes?: () => Running;
  cache?: () => CacheFigures | null;
}

interface Row { tree: string; folders: string[]; bytes: number; branch: string; landed: boolean; pooled: boolean; why: string | null }

const git = (cwd: string, args: readonly string[]) => gitRun([...args], { cwd, env: process.env, timeoutMs: 60_000 });
const total = (sizes: ReadonlyMap<string, number>, folders: readonly string[]): number => folders.reduce((sum, f) => sum + (sizes.get(f) ?? 0), 0);

/** The build folders among `doomed` that a build staying on disk names in its CMakeCache.txt (a source or a dependency read from it). */
function readByOthers(doomed: readonly string[], all: readonly string[]): Set<string> {
  const used = new Set<string>();
  const caches = all.filter((f) => !doomed.includes(f)).map((f) => readText(join(f, 'CMakeCache.txt')) ?? '');
  for (const folder of doomed) if (caches.some((text) => text.includes(`${folder}/`))) used.add(folder);
  return used;
}

function extras(main: string, checkouts: readonly string[], scratch: string, cache: CacheFigures | null, log: Logger): void {
  const scratchBytes = checkouts.flatMap((c) => scratchUnits(join(c, scratch))).reduce((sum, u) => sum + u.bytes, 0);
  const evidence = checkouts.map((c) => join(c, 'build/evidence')).filter((p) => existsSync(p));
  const beside = checkouts.flatMap((c) => git(c, ['ls-files', '-o', '--exclude-standard', '-z', '--', '*.pack-new']).stdout.split('\0').filter(Boolean)
    .map((p) => relative(main, join(c, p))));
  log(`scratch output (${scratch}/, every checkout): ${gigabytes(scratchBytes)}`);
  log(`evidence folders: ${evidence.length}, ${gigabytes(total(folderSizes(evidence, process.env), evidence))} (kept: write-once proofs)`);
  log(`.pack-new files: ${beside.length}${beside.length ? ` (read, then delete by hand): ${beside.slice(0, 8).join(', ')}${beside.length > 8 ? ', …' : ''}` : ''}`);
  log(cache ? `compiler cache: ${gigabytes(cache.used)} of ${gigabytes(cache.max)}, outside the project (kept)` : 'compiler cache: no ccache here');
}

export function cleanCommand(dir: string, log: Logger, { apply = false, force = false, now = Date.now(), processes = running, cache = () => ccacheFigures(process.env) }: CleanOptions = {}): number {
  const main = mainCheckout(dir);
  const trunkName = trunkOf(main, process.env).name;
  const trunk = [`origin/${trunkName}`, trunkName].find((r) => git(main, ['rev-parse', '--verify', '-q', r]).status === 0) ?? 'HEAD';
  const how = () => ({ env: process.env, caller: dir, now, processes: processes(), guards: readLayout(main).guards?.['git'] as object | undefined });
  const pool = new Set(reusePool(main).filter((w) => w.kept).map((w) => w.tree));
  const trees = listWorktrees(main);
  const own = buildFolders(main);
  const folders = new Map(trees.map((t) => [t, buildFolders(t)]));
  const all = [...own, ...[...folders.values()].flat()];
  const sizes = folderSizes(all, process.env, 900_000);
  const asked = how();
  const rows: Row[] = trees.map((tree) => ({
    tree, folders: folders.get(tree) ?? [], bytes: total(sizes, folders.get(tree) ?? []),
    branch: git(tree, ['symbolic-ref', '-q', '--short', 'HEAD']).stdout.trim() || 'detached',
    landed: git(tree, ['merge-base', '--is-ancestor', 'HEAD', trunk]).status === 0,
    pooled: pool.has(tree) || tree === baseTree(main), why: whyBusy(main, tree, asked),
  }));
  log(`main checkout: build ${gigabytes(total(sizes, own))} (never cleared)`);
  for (const r of [...rows].sort((a, b) => b.bytes - a.bytes)) {
    log(`${basename(r.tree)}: build ${gigabytes(r.bytes)}, ${r.branch}, ${r.landed ? `landed on ${trunk}` : 'not landed'}, ` +
      `${r.why === null ? 'idle' : `not idle (${r.why})`}${r.tree === baseTree(main) ? ', the base' : r.pooled ? ', in the reuse pool' : ''}`);
  }
  const everything = total(sizes, all);
  log(`build output in all: ${gigabytes(everything)} (warned past ${diskConfig(main).warnGb} GB, layout.json guards.disk.warnGb)`);
  const scratch = scratchFolder(readLayout(main));
  const figures = cache();
  extras(main, [main, ...trees], scratch, figures, log);
  const largest = [...sizes].sort((a, b) => b[1] - a[1])[0];
  if (largest) for (const line of [`largest build folder: ${relative(main, largest[0])} (${gigabytes(largest[1])})`, ...causeLines(largest[0])]) log(line);

  const find = cacheFinder(main, process.env);
  const caches = new Map([main, ...trees].map((c) => [c, find(c)]));
  const held = saidKept(main, [...caches.values()].flat(), log);

  const full = figures !== null && figures.max > 0 && figures.used >= figures.max * CACHE_FULL && !force;
  if (full) log('the compiler cache is nearly full: it does not hold what a cleared build held, so no build folder is cleared (raise it, or --force)');
  const open = rows.filter((r) => !full && !r.pooled && r.why === null && r.folders.length).sort((a, b) => builtAt(a.folders) - builtAt(b.folders));
  const doomed = open.flatMap((r) => r.folders);
  const read = readByOthers(doomed, all);
  const scratched = rows.filter((r) => !r.pooled && r.why === null).map((r) => r.tree);
  const rule = { days: diskConfig(main).scratchDays, now, processes: asked.processes, checkouts: [main, ...trees],
    kept: [...caches.values()].flat().map((c) => c.path) };
  for (const folder of read) log(`kept ${relative(main, folder)}: another build reads from it`);
  let freed = 0;
  for (const r of open) {
    const why = apply ? whyBusy(main, r.tree, how()) : null;   // judged again: someone may have started in it since
    if (why !== null) { log(`kept ${basename(r.tree)}: ${why}`); continue; }
    const keep = apply ? staying(r.tree, caches.get(r.tree) ?? []) : [];
    for (const folder of r.folders.filter((f) => !read.has(f))) {
      const before = sizes.get(folder) ?? 0;
      if (apply) clear(r.tree, folder, keep);
      const gone = Math.max(before - (apply ? total(folderSizes([folder].filter((f) => existsSync(f)), process.env), [folder]) : keptIn(folder, held)), 0);
      freed += gone;
      log(`${apply ? 'cleared' : 'would clear'} ${relative(main, folder)} (${gigabytes(gone)})`);
    }
  }
  const units = [main, ...scratched].flatMap((checkout) => oldScratch(checkout, scratch, rule));
  const scratchBytes = apply ? removeScratch(units) : units.reduce((sum, u) => sum + u.bytes, 0);
  const logs = [main, ...trees].map((c) => archiveLogs(join(c, '.claude', 'logs'), { apply, now }));
  const sum = (of: (r: Archived) => number): number => logs.reduce((n, r) => n + of(r), 0);
  log(`logs: ${gigabytes(sum((r) => r.bytes))} outside the archive; ${sum((r) => r.archived)} older than ${PLAIN_DAYS} days ${apply ? 'archived' : 'would be archived'} (${gigabytes(sum((r) => r.freed))}). No log is deleted; to delete old archives yourself: find .claude/logs/archive -name '*.gz' -mtime +90 -delete`);
  log(`${apply ? 'removed' : 'would remove'} ${units.length} scratch item(s) older than ${rule.days} days that no tracked file names (${gigabytes(scratchBytes)})`);
  log(apply ? `freed ${gigabytes(freed + scratchBytes + sum((r) => r.freed))}` : `${gigabytes(freed + scratchBytes + sum((r) => r.freed))} can be freed; nothing was deleted: \`clean --apply\` does it`);
  return 0;
}
