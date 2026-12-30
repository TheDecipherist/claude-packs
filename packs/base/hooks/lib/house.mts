// house: git-guard's house laws (the list at the top of git-guard.mts), one law with one copy. git-guard judges every git and gh
// call with it, and stage-guard calls it for its sweep law. Moved out of git-guard.mts (KWB-411): stage-guard imported the hook
// itself, so a project holding git-guard back got a stage-guard that crashed as it loaded; a hook imports only lib/.
//   house(cmd, cwd, env, cfg) -> the refusal's text, or null      DEFAULTS, HouseCfg: guards.git as the laws read it
import { ghLaw, pushLaw } from './git-auth.mts';
import type { HouseEnv } from './git-guard-selftest.mts';
import { baseName, gitParts } from './git-parts.mts';
import { escapeRegExp } from './glob.mts';
// not through pushed.mts: stop-verdict asks this module to judge its push, and the barrel would close a cycle
import { ownerPushes } from './branches-ahead.mts';
import { unpushedMessage } from './push-form.mts';
import { failed } from './remote-heads.mts';
import type { GitGuards } from './remote-heads.mts';
import { storedToken, writtenToken } from './token-store.mts';

/** guards.git as the house laws read it. */
export interface HouseCfg extends GitGuards { neverStage?: readonly string[] }

export const DEFAULTS: HouseCfg = {
  house: false,
  tokenVar: 'PERSONAL_GITHUB_TOKEN',
  ghAuth: 'token',       // 'cli': gh is logged in on this machine, so no call names a token
  trunkNeedsYes: false,  // true: only the owner pushes the trunk, so neither a commit nor the session's end waits for it
  pushNeedsYes: false,   // true: only the owner pushes, any branch: no commit or session end waits; Stop tells what GitHub lacks (KWB-157)
  trunks: ['main', 'master'],
  refuseTrunk: false,
  neverStage: ['~/firmware'],
  branchStart: 'git switch -c work/<name>',
  accountNote: '',
};                       // guards.git.owner unset: a push or a new repo is not held to one; safeRestore unset: no safe form is named

// What a push sends to: the URL in the command, or the URL of the remote it names (null when neither is known).
function pushTarget(w: readonly string[], here: string, env: HouseEnv): string | null {
  const a = w.slice(w.indexOf('push') + 1).filter((x) => !x.startsWith('-'));
  const first = a[0];
  if (first === undefined) return null;
  return /[:/]/.test(first) ? first : env.remoteUrl?.(here, first) ?? null;
}

// git's subcommand: the first word after git that is not an option (-C <dir> and -c <key=value> take one more)
function subOf(w: readonly string[]): string | undefined {
  let i = 1;
  while (i < w.length && (w[i] ?? '').startsWith('-')) i += ['-C', '-c', '--git-dir', '--work-tree'].includes(w[i] ?? '') ? 2 : 1;
  return w[i];
}

const neverRx = (entry: string): RegExp => (entry.startsWith('~/')
  ? new RegExp(`(~|\\$HOME|/Users/[^/\\s]+|/home/[^/\\s]+)/${escapeRegExp(entry.slice(2))}`)
  : new RegExp(escapeRegExp(entry.replace(/^\/+/, ''))));

const STAGE_ALL = 'Stage by explicit path: `git add <paths>` and `git commit -- <paths>`. `add -A`, `add .` and `commit -a` sweep in other work.';
const NO_VERIFY = 'Never --no-verify (or -n): the pre-commit hook is the gate. When it refuses, fix what it names; if a commit must hold something that fails the gates (a planted fault for a test), do not commit it: work on an uncommitted copy.';

/** A checkout, restore, stash, clean or reset over uncommitted work: the refusal's text, or null. */
function undoRefusal(p: string, here: string, env: HouseEnv, c: HouseCfg): string | null {
  const undo = p.match(/\bgit\b\s+(?:-C\s+\S+\s+)?(checkout|restore|stash|clean|reset)\b(.*)/);
  if (!undo) return null;
  const verb = undo[1] ?? '';
  const rest = undo[2] ?? '';
  const harmless = (verb === 'stash' && /\b(list|show|pop|apply)\b/.test(rest)) ||
    (verb === 'restore' && /\s--staged\b/.test(rest) && !/\s(--worktree|-W)\b/.test(rest)) ||
    (verb === 'reset' && !rest.includes('--hard')) || (verb === 'checkout' && /\s-b\b/.test(rest)) ||
    (verb === 'clean' && /\s-[a-zA-Z]*n/.test(rest)) ||
    (verb === 'checkout' && /\s--(?:theirs|ours)\b/.test(rest) && env.merging?.(here)); // KF-21: a conflict resolved, not an undo
  // a branch that points at HEAD's own commit: switching to it changes no file, so it loses nothing (KWB-next: the supervisor switched
  // the main checkout under a running task and the guard held it on the wrong branch)
  const onlyArg = rest.trim().split(/\s+/).filter(Boolean);
  if (verb === 'checkout' && onlyArg.length === 1 && !onlyArg[0]?.startsWith('-') && env.atHead?.(here, onlyArg[0] ?? '')) return null;
  if (harmless) return null;
  // an untracked file is touched only by clean: checkout, restore, stash and reset --hard leave it, and git itself refuses a
  // checkout that would overwrite one (KWB-147: a worktree's node_modules link, the status line's state file)
  const d = env.dirty(here).filter((l) => verb === 'clean' || !l.startsWith('??'));
  if (!d.length) return null;
  const safe = c.safeRestore
    ? `Commit it, or use the safe form: ${c.safeRestore} (git status, every dirty file copied aside and checked, then only those paths restored).`
    : 'Commit it first (a work-in-progress commit on a branch), then undo what you meant to.';
  return `\`git ${verb}\` on a tree with uncommitted work. Two days of work were lost this way. Uncommitted now:\n    ${d.slice(0, 12).join('\n    ')}\n${safe} No override exists.`;
}

export function house(cmd: string, cwd: string, env: HouseEnv, cfg: HouseCfg = {}): string | null {
  const c: HouseCfg = { ...DEFAULTS, ...cfg };
  const owner = c.owner;
  const tok = c.tokenVar ?? 'PERSONAL_GITHUB_TOKEN';
  let pushedBefore = false;
  for (const { here, w } of gitParts(cmd, cwd)) {
    const p = w.join(' ');
    const sub = baseName(w[0]) === 'git' ? subOf(w) : undefined; // the subcommand, never a word in an argument: `git rev-parse x^{commit}` commits nothing
    const dryRun = sub === 'add' && /\s(-n|--dry-run)(\s|$)/.test(p); // KF-10: it stages nothing
    if ((sub === 'add' && !dryRun && /(\s-A\b|\s--all\b|\s\.(\s|$))/.test(p)) || (sub === 'commit' && /\s-[a-zA-Z]*a[a-zA-Z]*\b(?!\S)/.test(p) && !p.includes('--amend'))) return STAGE_ALL;
    for (const never of c.neverStage ?? []) if (sub === 'add' && neverRx(never).test(p)) return `Nothing under ${never} is ever committed.`;
    const undone = undoRefusal(p, here, env, c);
    if (undone) return undone;
    if (/\bgit\b.*\bbranch\b.*\s(-D|-d|--delete)\b/.test(p) || /\bgit\b.*\bpush\b.*(\s--delete\b|\s:[\w/.-]+)/.test(p)) {
      return 'A branch is never deleted. Branches are the record of the build; they stay, here and on GitHub.';
    }
    if (['rebase', 'filter-branch'].includes(sub ?? '') || (sub === 'commit' && p.includes('--amend'))) return 'Nothing is rebased or amended. Make a new commit.';
    if (['commit', 'push', 'merge', 'am'].includes(sub ?? '') && /\s(--no-verify|-n)(\s|$)/.test(p)) return NO_VERIFY;
    if (c.refuseTrunk && sub === 'commit' && (c.trunks ?? []).includes(env.branch(here) ?? '') && env.hasHead(here)) {
      return `This is the trunk. Every task is built on its own branch and merged when complete: ${c.branchStart}.`;
    }
    // WB-107: an agent's isolated worktree cannot push (its harness refuses), so the lead pushes its branch; Stop still holds it
    if (!pushedBefore && env.unpushed && sub === 'commit' && !/\/\.claude\/worktrees\/agent-[^/]+(\/|$)/.test(here) && !ownerPushes(c, env.branch(here))) {
      const u = env.unpushed(here, c);
      if (failed(u)) env.warn?.(`git-guard: GitHub was not checked before this commit (${u.error}); the commit goes ahead unchecked. Push when it is back (KWB-26).`);
      else if (u?.commits.length) return unpushedMessage(u, c);
    }
    if (/\bgit\b.*\bpush\b/.test(p)) {
      if (/\s(-f|--force|--force-with-lease)\b/.test(p)) return 'Never force a push. Nothing pushed is rebased or amended.';
      const refused = pushLaw(p, pushTarget(w, here, env), c);
      if (refused) return refused;
      pushedBefore = true;
    }
    const ghRefused = ghLaw(cmd, p, c, env.vars ?? {}, env.login);   // env.login: gh's own account, asked only when a gh call is refused
    if (ghRefused) return ghRefused;
    if (/\bgh\s+repo\s+create\b/.test(p) && ((owner && !p.includes(`${owner}/`)) || !p.includes('--private'))) return `A repo is created as ${owner ? `${owner}/` : ''}<name> --private.`;
    const stored = sub === undefined ? null : storedToken(p, sub, tok);
    if (stored) return stored;
  }
  const written = writtenToken(cmd, tok);
  if (written) return written;
  if (/\b(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/.test(cmd)) return `A literal GitHub token is in this command. Use $${tok} from ~/.env.`;
  return null;
}
