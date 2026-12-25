// git-guard (PreToolUse, Bash; and Stop): the git mistakes that cost days, refused before the command runs. Exit 2 refuses.
//
// ALWAYS (Sub37 WB-3): a token never lands in git config. `git push -u <url-with-token>` records that URL as the
// branch's upstream, and `remote add/set-url`, `clone`, `submodule` and `config` store it as a remote; the token then
// sits in .git/config in plain text. Pushing to a token URL WITHOUT -u stores nothing and is allowed.
//
// THE HOUSE LAWS: a new install has them (KF-8). A project installed before 1.1.0 switches them on itself, with .claude/layout.json
// "enable": ["guards/git-house"] or "guards": { "git": { "house": true } }; one whose history is on main moves to the branch flow first:
//   1. No `git add -A`, `add .`, `add --all`, `commit -a`. Stage by path.
//   2. No checkout / restore / stash / reset --hard / clean over uncommitted work; no override lets one through.
//      `git restore --staged` (unstage only) passes. The project's safe form, if any, is named (guards.git.safeRestore).
//   3. A push names https://...github.com/<owner>/<repo>.git with the token variable, and never forces.
//   4. Every `gh` names the token (GH_TOKEN=$<tokenVar>); a repo is created as <owner>/<name> --private.
//   5. A token is never written into a remote URL or a config file, and never pasted literally.
//   6. Nothing under a never-staged folder (~/firmware) is staged.
//   7. No branch is deleted; nothing is rebased or amended; no hook is skipped (--no-verify).
//   8. With guards.git.refuseTrunk true: no commit straight onto a trunk (main, master); guards.git.branchStart says how.
//   9. No commit while the branch's earlier commits are not on GitHub (a new branch's first commit passes; a push earlier
//      in the same command counts), and at Stop no local branch ahead of GitHub or missing there (KWB-26; lib/pushed.mts:
//      GitHub's heads looked up at most once a minute, out of reach means a warning, never a refusal). With
//      guards.git.pushNeedsYes every push is the owner's: neither half refuses, and Stop tells, once a session, the
//      branches holding commits no GitHub branch has (KWB-157).
//  10. At Stop, no landing leaves the main checkout's trunk behind the remote's (KWB-96, lib/trunk-lag.mts): refused while the
//      main checkout holds the trunk with nothing uncommitted; with uncommitted work or another branch there, the user is told.
// Only a real git or gh call is judged: heredoc bodies and quoted text are blanked, and a part counts only when its
// first word (after VAR=value) is git or gh. `cd` and `git -C` move the folder the dirty-tree and trunk checks look at.
// The laws hold in every repo a command reaches. `--selftest` proves both halves.
// On the hook contract (typescript order W4): `hook(event, ctx)` returns its Verdict. `problem` (the token law) and `house`
// (the house laws) are exported for the selftest and for stage-guard, which calls the same law. Its state is kept out of the
// project: GitHub's last look in the git dir, a session's Stop memory in the caller's TMPDIR (lib/remote-heads.mts, stop-verdict.mts).
import { fileURLToPath } from 'node:url';
import { bareWords } from './lib/command-prefix.mts';
import { NEW_INSTALL_GIT, loggedInAs } from './lib/git-auth.mts';
import type { HouseEnv } from './lib/git-guard-selftest.mts';
import { gitConfigRead } from './lib/git-config.mts';
import { pushDirs } from './lib/git-parts.mts';
import { gitLines, gitOut, gitRun } from './lib/git-run.mts';
import { headRead } from './lib/git-state.mts';
import { contextOf, isMain, runAsHook } from './lib/hook-log.mts';
import { DEFAULTS, house, type HouseCfg } from './lib/house.mts';
import { isRecord, toJson } from './lib/json.mts';
import { forRepo, stopVerdict, unpushed } from './lib/pushed.mts';
import type { GitEnv, GitGuards } from './lib/remote-heads.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import { landedLater, refreshLater, refreshStop } from './lib/stop-look.mts';
import { trunkLag } from './lib/trunk-lag.mts';
import type { Hook, HookContext } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';

// ---------- always: a token never stored ----------
const URL_USER = /\b[a-z][\w+.-]*:\/\/([^\s/@\x27\x22]+)@/gi;   // \x27 and \x22 are the two quote marks
const SECRET_USER = /:|\$|^(gh[pousr]_|github_pat_|glpat-|x-access-token|oauth2)/i;

export const tokenUrls = (text: string): string[] => [...text.matchAll(URL_USER)].filter((m) => SECRET_USER.test(m[1] ?? '')).map((m) => m[0]);
export const mask = (url: string): string => url.replace(/:\/\/[^@]+@/, '://***@');

// Each git subcommand that would store a token URL in git config, and what it stores (null: this form stores nothing).
const STORES_TOKEN: Readonly<Record<string, (args: string, where: string) => string | null>> = {
  push: (args, where) => (/(^|\s)(--set-upstream|-[a-zA-Z]*u[a-zA-Z]*)(\s|$)/.test(args) ? `push -u with ${where} would write the token into .git/config as the branch's upstream` : null),
  remote: (args, where) => (/^\s*(add|set-url)\b/.test(args) ? `remote ${args.trim().split(/\s+/)[0]} would store ${where} in .git/config` : null),
  clone: (_args, where) => `clone would store ${where} as origin in the new repo's .git/config`,
  submodule: (_args, where) => `submodule would store ${where} in .gitmodules and .git/config`,
  config: (_args, where) => `config would store ${where} in git config`,
};

export function problem(command: string): string | null {
  for (const raw of command.split(/&&|\|\||;|\||\n/)) {
    const m = bareWords(raw.trim().split(/\s+/)).join(' ').match(/^git((?:\s+(?:-C|-c)\s+\S+)*)\s+([\w-]+)(.*)$/);
    if (!m) continue;
    const sub = m[2] ?? '';
    const args = m[3] ?? '';
    const urls = tokenUrls(args);
    const first = urls[0];
    if (first === undefined) continue;
    const stored = Object.hasOwn(STORES_TOKEN, sub) ? STORES_TOKEN[sub]?.(args, mask(first)) : null;
    if (stored) return stored;
  }
  return null;
}

// ---------- the house laws: lib/house.mts (stage-guard calls the same law; a hook never imports a hook, KWB-411) ----------
const at = (cwd: string, env: GitEnv): { cwd: string; env: NonNullable<GitEnv>; timeoutMs: number } => ({ cwd, env, timeoutMs: 10_000 });

/** What the house laws ask of the machine, answered by git and gh in the caller's environment. */
function realEnv(env: NonNullable<GitEnv>): HouseEnv {
  return {
    vars: env,
    login: () => loggedInAs(env),
    dirty: (cwd) => gitLines(['--no-optional-locks', 'status', '--porcelain'], at(cwd, env)).filter((l) => l.trim()),
    // the branch and HEAD's commit come from the git dir's files (no process); a folder that is not a checkout's own asks git
    branch: (cwd) => headRead(cwd, () => gitOut(['rev-parse', '--abbrev-ref', 'HEAD'], at(cwd, env)) ?? '', (h) => (h.sha === null ? '' : h.branch ?? 'HEAD')),
    hasHead: (cwd) => headRead(cwd, () => gitRun(['rev-parse', '-q', '--verify', 'HEAD'], at(cwd, env)).ok, (h) => h.sha !== null),
    remoteUrl: (cwd, name) => { const config = gitConfigRead(cwd, env); return (config ? config.get('remote', name, 'url') : gitOut(['remote', 'get-url', name], at(cwd, env))) || null; },
    merging: (cwd) => gitRun(['rev-parse', '-q', '--verify', 'MERGE_HEAD'], at(cwd, env)).ok,
    atHead: (cwd, name) => {
      const ref = gitOut(['rev-parse', '-q', '--verify', `refs/heads/${name}^{commit}`], at(cwd, env));
      return ref !== null && ref !== '' && ref === gitOut(['rev-parse', 'HEAD'], at(cwd, env));
    },
  };
}

/** A refused call is refused whole: the writes before the guarded command did not run either (KWB-516). */
const NOTHING_RAN = 'Nothing in this call ran: redo the whole call, every write before the guarded command included.';

const TOKEN_HELP = 'A token is used, never stored. Push with a one-shot credential helper that reads it from the environment:\n' +
  "  git -c credential.helper='!f() { echo username=x-access-token; echo password=$TOKEN; }; f' push -u origin <branch>\n" +
  'or push to the token URL without -u, then set the upstream by name:\n' +
  '  git config branch.<branch>.remote origin && git config branch.<branch>.merge refs/heads/<branch>\n';

/** guards.git from the layout, as an object, whatever else the layout holds under it. */
function gitGuards(guards: Readonly<Record<string, unknown>> | undefined): GitGuards {
  const git = guards?.['git'];
  return isRecord(git) ? git as GitGuards : {};
}

const SELF = fileURLToPath(import.meta.url);

/** The project's laws: its own layout (KF-8: an existing project opts in). */
const cfgOf = (ctx: Pick<HookContext, 'layout'>): HouseCfg => {
  const cfg: HouseCfg = { ...DEFAULTS, ...(ctx.layout.enable?.includes('guards/git-house') ? NEW_INSTALL_GIT : {}), ...gitGuards(ctx.layout.guards) };
  const named = ctx.layout.trunk; // the project's trunk (KWB-389) is a trunk beside the listed ones
  return named && !cfg.trunks?.includes(named) ? { ...cfg, trunks: [...(cfg.trunks ?? []), named] } : cfg;
};

export const hook: Hook = (event, ctx) => {
  const command = event.tool_input?.command ?? '';
  const cfg = cfgOf(ctx);
  if (event.hook_event_name === 'Stop') {
    if (!cfg.house) return pass;
    // KWB-96: and the main checkout's trunk; the look comes from the kept one while no ref changed (W8.3)
    const v = stopVerdict(ctx.projectDir, ctx.env, cfg, event.session_id, { lag: trunkLag, now: ctx.now, refresh: () => refreshLater(SELF, ctx.projectDir, ctx.env, 0) });
    return { code: v.code, stdout: v.stdout ?? '', stderr: v.stderr ?? '' };
  }
  const why = problem(command);
  if (why) return refuse(`BLOCKED by git-guard: ${why}.\n${TOKEN_HELP}${NOTHING_RAN}\n`);
  if (!cfg.house || !/git|gh |ghp_|github_pat_/.test(command)) return pass;
  const warnings: string[] = [];
  const real = realEnv(ctx.env);
  const env: HouseEnv = {
    ...real,
    unpushed: (cwd, c) => unpushed(cwd, ctx.env, real.branch(cwd), forRepo(cwd, ctx.env, ctx.projectDir, c)),
    warn: (m) => warnings.push(m),
  };
  const reason = house(command, event.cwd ?? ctx.cwd, env, cfg);
  if (!reason && (cfg.stopCacheMs ?? 1) > 0) landedLater(SELF, command, ctx.projectDir, ctx.env, pushDirs(command, event.cwd ?? ctx.cwd));
  const stdout = warnings.length ? toJson({ systemMessage: warnings.join('\n') }) : '';
  return reason ? { ...refuse(`git-guard: ${reason}\n${NOTHING_RAN}\n`), stdout } : { ...pass, stdout };
};

const TOKEN_URL = 'https://x-access-token:abc@github.com/a/b.git';

/** A command that stores a token is refused whichever checkout `-C` names; a plain push is not. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'push -u with a token URL, git -C the worktree', event: { tool_name: 'Bash', tool_input: { command: `git -C {wt} push -u ${TOKEN_URL} work/x` } }, want: 2 },
    { label: 'push -u to a named remote, git -C the worktree', event: { tool_name: 'Bash', tool_input: { command: 'git -C {wt} push -u origin work/x' } }, want: 0 },
  ],
};

export async function selftest(): Promise<number> {
  const { selftest: run } = await import('./lib/git-guard-selftest.mts');
  return run(fileURLToPath(import.meta.url), { problem, house });
}

/** `--refresh-stop <ms>`: the detached refresh of the kept Stop look, started by the hook itself (lib/stop-look.mts). */
async function refreshFlag(args: readonly string[]): Promise<number> {
  const ctx = contextOf();
  await refreshStop(ctx.projectDir, ctx.env, cfgOf(ctx), trunkLag, Number(args[args.indexOf('--refresh-stop') + 1]) || 0, args.includes('--push'));
  return 0;
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'git-guard', hook, selftest, { flags: { '--refresh-stop': refreshFlag } });
