// The last step of `npm run ship` (KWB-455): the projects that use the kit take the release. A project is a sibling of the kit's main
// checkout whose package.json names the package or whose node_modules links to the kit, and whose install lock names an older kit.
// Each gets `node .claude/tools/kit.mjs update` on a new branch (`work/kit-<version>`) in a worktree inside the project
// (`.claude/worktrees/kit-<version>`, from the fetched trunk); `.claude/` and CLAUDE.md are committed by name and the branch is pushed.
// Landing stays each project's own rule: the line printed says where the branch is. Nothing here stops the ship: a project that cannot
// take the update is skipped, with the reason.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { readText } from '../packs/base/hooks/lib/files.mts';
import { gitOut, gitRun } from '../packs/base/hooks/lib/git-run.mts';
import { parseJson } from '../packs/base/hooks/lib/json.mts';
import type { Env } from '../packs/base/hooks/lib/types.d.mts';
import { LOCK } from '../lib/manifest.mts';
import { githubRemote, gitWithToken } from './release-state.mts';

export const PACKAGE = '@thedecipherist/claude-packs';
const byVersion = (a: number[], b: number[]): number => (a[0] ?? 0) - (b[0] ?? 0) || (a[1] ?? 0) - (b[1] ?? 0) || (a[2] ?? 0) - (b[2] ?? 0);

/** True when the version a project installed is older than the release (an install with no kit named is not a kit install). */
export function needsUpdate(installed: string | null | undefined, release: string): boolean {
  if (!installed || !/^\d+\.\d+\.\d+/.test(installed)) return false;
  const num = (v: string): number[] => v.split('.').slice(0, 3).map((n) => Number.parseInt(n, 10) || 0);
  return byVersion(num(installed), num(release)) < 0;
}

/** The ~/.env variable that holds the token of the account that owns a GitHub remote, or null for a remote that is not GitHub's. */
export function tokenVarFor(url: string, env: Env): string | null {
  const owner = /github\.com[:/]([^/\s]+)\//.exec(url)?.[1]?.toLowerCase();
  if (owner === undefined) return null;
  return owner === 'thedecipherist' ? (env.KIT_GITHUB_TOKEN_VAR ?? 'PERSONAL_GITHUB_TOKEN') : 'MONGODB_GITHUB_TOKEN';
}

export const branchFor = (version: string): string => `work/kit-${version}`;
export const worktreeFor = (version: string): string => join('.claude', 'worktrees', `kit-${version}`);

export interface ProjectResult { project: string; status: 'updated' | 'skipped' | 'current'; branch?: string; why?: string }

/** One line a project's result prints: updated on its branch with the landing note, or skipped and why. */
export function reportLine(r: ProjectResult): string {
  if (r.status === 'updated') return `${r.project}: updated on branch ${r.branch ?? ''} (pushed); land it by ${r.project}'s own rule, from its fetched trunk`;
  if (r.status === 'current') return `${r.project}: already current`;
  return `${r.project}: skipped: ${r.why ?? ''}`;
}

const usesKit = (dir: string, kit: string): boolean => {
  const pkg = parseJson<Record<string, Record<string, string> | undefined>>(readText(join(dir, 'package.json')));
  const named = ['dependencies', 'devDependencies', 'optionalDependencies'].some((k) => pkg?.[k]?.[PACKAGE] !== undefined);
  const link = join(dir, 'node_modules', PACKAGE);
  let linked = false;
  try { linked = existsSync(link) && realpathSync(link) === kit; } catch { linked = false; }
  return named || linked;
};

/** The main checkout of the repository `root` is in. */
export function mainCheckout(root: string): string {
  const common = gitOut(['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: root, env: process.env });
  return common === null ? resolve(root) : dirname(common);
}

/** The projects beside the repository's main checkout that use the kit, with their installed version. */
export function findProjects(root: string): { project: string; installed: string }[] {
  const kit = mainCheckout(root);
  const real = (p: string): string => { try { return realpathSync(p); } catch { return p; } };
  const beside = dirname(kit);
  return readdirSync(beside, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => join(beside, e.name)).filter((d) => real(d) !== real(kit) && existsSync(join(d, '.git')) && usesKit(d, real(kit)))
    .flatMap((d) => { const lock = parseJson<{ kit?: string }>(readText(join(d, '.claude', LOCK))); return lock?.kit ? [{ project: d, installed: lock.kit }] : []; });
}

/** The trunk a project lands on: its layout's `trunk`, else the remote's default branch, else main. */
function trunkOf(project: string, env: Env): string {
  const layout = parseJson<{ trunk?: string }>(readText(join(project, '.claude', 'layout.json')));
  const head = gitOut(['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], { cwd: project, env })?.replace(/^origin\//, '');
  return layout?.trunk?.replace(/^origin\//, '') ?? head ?? 'main';
}

/** The update of one project, in a worktree of its own; every refusal is a skip with the reason. */
export function updateProject(project: string, release: string, env: Env, tokens: Env): ProjectResult {
  const skip = (why: string): ProjectResult => ({ project, status: 'skipped', why });
  const url = gitOut(['remote', 'get-url', 'origin'], { cwd: project, env });
  if (!url) return skip('no remote named origin');
  const tokenVar = tokenVarFor(url, env);
  const token = tokenVar === null ? undefined : tokens[tokenVar];
  if (tokenVar !== null && !token) return skip(`${tokenVar} is not set (the remote is ${url})`);
  const gitEnv: Env = { ...env, ...(token ? { GH_TOKEN: token } : {}) };
  const target = tokenVar === null ? 'origin' : githubRemote(url);
  const remote = (...args: string[]): string[] => (tokenVar === null ? args : gitWithToken(...args));
  const trunk = trunkOf(project, env);
  const fetched = gitRun(remote('fetch', target, `+refs/heads/${trunk}:refs/remotes/origin/${trunk}`), { cwd: project, env: gitEnv, timeoutMs: 300_000 });
  if (!fetched.ok) return skip(`fetching ${trunk} failed: ${fetched.stderr.trim().split('\n').pop() ?? ''}`);
  const branch = branchFor(release);
  const tree = join(project, worktreeFor(release));
  if (gitOut(['rev-parse', '--verify', '--quiet', `refs/heads/${branch}`], { cwd: project, env }) !== null || existsSync(tree)) return skip(`${branch} or ${worktreeFor(release)} already exists: finish or remove it`);
  const made = gitRun(['worktree', 'add', worktreeFor(release), '-b', branch, `origin/${trunk}`], { cwd: project, env });
  if (!made.ok) return skip(`making the worktree failed: ${made.stderr.trim().split('\n').pop() ?? ''}`);
  const updater = join(tree, '.claude', 'tools', 'kit.mjs');
  if (!existsSync(updater)) return skip(`${trunk} has no .claude/tools/kit.mjs (the kit is not committed there)`);
  const ran = spawnSync('node', [updater, 'update'], { cwd: tree, env: { ...env }, encoding: 'utf8', timeout: 600_000 });
  if (ran.status !== 0) return skip(`kit.mjs update refused (exit ${ran.status ?? 'none'}): ${`${ran.stdout}${ran.stderr}`.trim().split('\n').slice(-3).join(' | ')}`);
  const paths = ['.claude', ...(existsSync(join(tree, 'CLAUDE.md')) ? ['CLAUDE.md'] : [])];
  const staged = gitRun(['add', '--', ...paths], { cwd: tree, env });
  if (!staged.ok) return skip(`staging ${paths.join(' ')} failed: ${staged.stderr.trim()}`);
  if (gitRun(['diff', '--cached', '--quiet'], { cwd: tree, env }).ok) return { project, status: 'current' };
  const committed = gitRun(['commit', '-m', `Kit update ${release}: .claude/, CLAUDE.md's generated block and the lock`, '--', ...paths], { cwd: tree, env });
  if (!committed.ok) return skip(`the commit was refused: ${`${committed.stdout}${committed.stderr}`.trim().split('\n').slice(-3).join(' | ')}`);
  const pushed = gitRun(remote('push', target, `${branch}:refs/heads/${branch}`), { cwd: tree, env: gitEnv, timeoutMs: 300_000 });
  if (!pushed.ok) return skip(`pushing ${branch} failed (the commit is in ${tree}): ${pushed.stderr.trim().split('\n').pop() ?? ''}`);
  return { project, status: 'updated', branch };
}

/** The projects that take the release, one line each; `dryRun` only lists them. */
export function updateProjects(root: string, release: string, env: Env, tokens: Env, log: (line: string) => void, dryRun = false): ProjectResult[] {
  const found = findProjects(root);
  const results: ProjectResult[] = [];
  for (const { project, installed } of found) {
    if (!needsUpdate(installed, release)) { results.push({ project, status: 'current' }); continue; }
    if (dryRun) { log(`would update ${project} (kit ${installed}) on ${branchFor(release)}`); continue; }
    results.push(updateProject(project, release, env, tokens));
  }
  if (!dryRun) for (const r of results) log(reportLine(r));
  if (found.length === 0) log('no project beside the kit uses it');
  return results;
}
