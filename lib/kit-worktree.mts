// worktree: a project's worktree made where the kit's laws reach it, with the inputs git leaves out (KWB-412). A look's reference
// pictures are often git-ignored (the user's own pictures, too big or not theirs to commit), so `git worktree add` made a checkout with
// none: every look gate in it failed on "not on this machine", and an agent copied the pictures across by hand from another worktree.
//   worktree add <name> --branch <b> --from <ref> [--fresh]
//                                                   an idle worktree that already holds a built build folder is switched to the new
//                                                   branch (KWB-585: its build is incremental); else, or with --fresh,
//                                                   .claude/worktrees/<name> on a new branch. Then `worktree link`
//   worktree base                                   the base worktree made, brought to the trunk and built (kit-base.mts, KWB-586)
//   worktree prune-builds [--dry-run] [--force]     the build trees of landed worktrees beyond the reuse pool (kit-prune.mts, KWB-551)
//   worktree link <name>                            each git-ignored file in a folder holding a look's reference picture, linked
//                                                   to the main checkout's copy (a gate reads pictures beside its references too:
//                                                   bandwarp's page looks read the panel pictures for their depth, KWB-413)
// A `--from <remote>/<branch>` is the remote's own head, not the local tracking ref: every push goes by URL and moves no such ref, so a
// worktree once started 294 commits behind (KWB-514). It asks the remote once and fetches into the ref when they differ.
// A link points at the main checkout's file, so a picture the user replaces there is the one every worktree reads, and nothing is
// copied that could go stale. A tracked picture comes with the checkout and is left alone.
import { existsSync, lstatSync, mkdirSync, symlinkSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';
import { survey } from '../packs/base/hooks/lib/idle-worktree.mts';
import type { Running, Surveyed } from '../packs/base/hooks/lib/idle-worktree.mts';
import { readLayout } from '../packs/base/hooks/lib/layout.mts';
import { referencesOf } from '../packs/base/hooks/lib/look-stop.mts';
import { commonGitDir } from '../packs/base/hooks/lib/project.mts';
import { freshRemoteRef } from '../packs/base/hooks/lib/remote-ref.mts';
import type { RefFresh, RefStale } from '../packs/base/hooks/lib/remote-ref.mts';
import type { HeadsOptions } from '../packs/base/hooks/lib/remote-heads.mts';
import type { Logger } from '../packs/base/hooks/lib/types.d.mts';
import { waitHold } from './clean-lock.mts';
import { refreshBase } from './kit-base.mts';
import { pruneBuilds } from './kit-prune.mts';

export const WORKTREES = join('.claude', 'worktrees');
const REUSE_WAIT_MS = 5 * 60_000;

/** The main checkout of the repo `dir` is in: the folder its shared git dir belongs to. */
export function mainCheckout(dir: string): string {
  const common = commonGitDir(dir);
  if (common === null) throw new Error(`${dir} is not in a git repo`);
  return dirname(resolve(dir, common));
}

/** Each git-ignored file the main checkout has in a folder holding a look's reference picture (the pictures a worktree lacks). */
export function ignoredReferences(main: string): string[] {
  const folders = [...new Set((readLayout(main).looks ?? []).flatMap(referencesOf).map((p) => dirname(p)))].sort();
  if (!folders.length) return [];
  const listed = gitRun(['ls-files', '--others', '--ignored', '--exclude-standard', '-z', '--', ...folders], { cwd: main, env: process.env });
  return [...new Set(listed.stdout.split('\0').filter(Boolean))].filter((p) => existsSync(join(main, p))).sort();
}

const present = (path: string): boolean => { try { lstatSync(path); return true; } catch { return false; } };

/** Links each git-ignored reference into the worktree `tree`; a path already there (a link or a file) is left. Returns what it linked. */
export function linkReferences(main: string, tree: string): string[] {
  const made: string[] = [];
  for (const path of ignoredReferences(main)) {
    const at = join(tree, path);
    if (present(at)) continue;
    mkdirSync(dirname(at), { recursive: true });
    symlinkSync(join(main, path), at);
    made.push(path);
  }
  return made;
}

/** The layout's guards.git (the token's name, the repo), for the look at the remote. */
function gitGuards(main: string): HeadsOptions {
  const git = readLayout(main).guards?.['git'];
  return typeof git === 'object' && git !== null ? git as HeadsOptions : {};
}

/** How a worktree is asked for: `fresh` never reuses one; `processes` stands for the machine's, in a test. */
export interface AddOptions { fresh?: boolean; caller?: string; processes?: Running }

export interface Added {
  tree: string; linked: string[]; fresh: RefFresh | RefStale | null;
  /** The built folders kept, when an idle worktree was switched; null for a new one. */
  reused: string[] | null;
  /** Why no worktree was reused, for a new one. */
  because: string[];
}

/** Switches the idle built worktree nearest to `sha` (the fewest files to build again) to a new branch; null when none takes it. */
function reuse(main: string, branch: string, sha: string, how: AddOptions): { found: Surveyed | null; because: string[] } {
  const all = [...survey(main, { env: process.env, guards: gitGuards(main), ...how })];
  const because = all.filter((s) => s.why !== null).map((s) => `${basename(s.tree)}: ${s.why}`);
  const far = (tree: string): number => gitRun(['diff', '--name-only', 'HEAD', sha], { cwd: tree, env: process.env }).stdout.split('\n').length;
  for (const found of all.filter((s) => s.why === null).map((s) => ({ s, n: far(s.tree) })).sort((a, b) => a.n - b.n).map((x) => x.s)) {
    const switched = gitRun(['switch', '-c', branch, sha], { cwd: found.tree, env: process.env, timeoutMs: 120_000 });
    if (switched.status === 0) return { found, because };
    because.push(`${basename(found.tree)}: git switch refused (${switched.stderr.trim().split('\n')[0]})`);
  }
  if (!all.length) because.push('no worktree holds a built build folder');
  return { found: null, because };
}

/** A worktree for a new branch from `from`: an idle built one switched to it, else .claude/worktrees/<name> made in the main checkout
 *  of `dir`; its references linked. A `from` that names a remote's branch is first made level with the remote's own head (`fresh`:
 *  what was found; null when `from` is no such ref). */
export function addWorktree(dir: string, name: string, branch: string, from: string, how: AddOptions = {}): Added {
  if (!/^[\w.-]+$/.test(name)) throw new Error(`a worktree's name is letters, digits, dots and dashes: "${name}"`);
  const main = mainCheckout(dir);
  const fresh = freshRemoteRef(main, process.env, from, gitGuards(main));
  let because = ['--fresh asks for a new one'];
  if (!how.fresh) {
    const sha = gitRun(['rev-parse', '--verify', '-q', `${from}^{commit}`], { cwd: main, env: process.env }).stdout.trim();
    if (!sha) throw new Error(`no commit at --from ${from}`);
    if (gitRun(['rev-parse', '--verify', '-q', `refs/heads/${branch}`], { cwd: main, env: process.env }).status === 0) throw new Error(`branch ${branch} exists already`);
    const hold = waitHold(main, 'reuse', REUSE_WAIT_MS);
    let tried: ReturnType<typeof reuse>;
    try {
      tried = hold.by === null ? reuse(main, branch, sha, { caller: dir, ...how })
        : { found: null, because: [`another worktree add (pid ${hold.by}) has been choosing one for too long`] };
    } finally { hold.release(); }
    if (tried.found) return { tree: tried.found.tree, linked: linkReferences(main, tried.found.tree), fresh, reused: tried.found.built, because: [] };
    because = tried.because;
  }
  const tree = join(main, WORKTREES, name);
  const made = gitRun(['worktree', 'add', tree, '-b', branch, from], { cwd: main, env: process.env, timeoutMs: 120_000 });
  if (made.status !== 0) throw new Error(`git worktree add failed: ${made.stderr.trim()}`);
  return { tree, linked: linkReferences(main, tree), fresh, reused: null, because };
}

/** `worktree add|link|base|prune-builds`: what it made or cleared, one line each. */
export function worktreeCommand(dir: string, rest: readonly string[], value: Readonly<Record<string, string | undefined>>, log: Logger, dryRun = false, forceNew = false, force = false): number {
  const [verb, name] = rest;
  if (verb === 'prune-builds') {
    const main = mainCheckout(dir);
    return pruneBuilds(main, gitGuards(main), dryRun || rest.includes('--dry-run'), log, force);
  }
  if (verb === 'base') return refreshBase(dir, log);
  if (name === undefined || (verb !== 'add' && verb !== 'link')) {
    throw new Error('use `worktree add <name> --branch <b> --from <ref> [--fresh]`, `worktree link <name>`, `worktree base` or `worktree prune-builds [--dry-run]`');
  }
  let tree: string;
  let linked: string[];
  let fresh: RefFresh | RefStale | null = null;
  if (verb === 'add') {
    const branch = value['--branch'];
    const from = value['--from'];
    if (!branch || !from) throw new Error('worktree add needs --branch <new branch> and --from <ref> (the fetched trunk, origin/<trunk>)');
    const added = addWorktree(dir, name, branch, from, { fresh: forceNew });
    ({ tree, linked, fresh } = added);
    if (added.reused) {
      log(`reused ${relative(mainCheckout(dir), tree)} (built build folder kept: ${added.reused.map((d) => relative(tree, d)).join(', ')}): now on ${branch}; work there, not in ${join(WORKTREES, name)}`);
    } else {
      log(`new worktree, so its first build configures and compiles everything (the slow path): ${added.because.join('; ')}`);
    }
  } else {
    const main = mainCheckout(dir);
    tree = join(main, WORKTREES, name);
    if (!existsSync(tree)) throw new Error(`no worktree at ${tree}`);
    linked = linkReferences(main, tree);
  }
  if (fresh && 'error' in fresh) log(`warning: ${fresh.ref} could not be checked against the remote (${fresh.error}); the worktree starts from the local ref as it is`);
  else if (fresh?.moved) log(`${fresh.ref} was behind the remote: fetched to ${fresh.sha.slice(0, 7)} before branching`);
  log(`${tree}: ${linked.length} git-ignored reference picture(s) linked to the main checkout`);
  for (const path of linked) log(`  ${path}`);
  return 0;
}
