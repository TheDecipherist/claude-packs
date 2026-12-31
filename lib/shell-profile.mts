// Go on PATH for every shell this user starts (KWB-487). One marked block goes into each shell profile that exists (.profile,
// .bash_profile, .bashrc, .zprofile, .zshrc; .profile and the login shell's rc file when none does), written once and replaced on
// the next run. It is then proved the way a user and Claude Code meet it: a NEW shell, login and interactive, started from the
// profiles with a bare system PATH, must find each program by PATH alone, and the go it finds first must be the version installed.
//   pathBlock(dirs, home)          the block's text
//   withBlock(text, block)         a profile's text with the block in it once, at the end
//   writePathBlock(dirs, env)      the block in each profile; the files written
//   proveOnPath(programs, env, go) for each shell and form, what it lacks: [] when every program is found
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import type { Env } from '../packs/base/hooks/lib/types.d.mts';

export const START = '# >>> claude-packs: Go on PATH >>>';
export const END = '# <<< claude-packs: Go on PATH <<<';
const PROFILES = ['.profile', '.bash_profile', '.bashrc', '.zprofile', '.zshrc'];
const SHELLS = ['bash', 'zsh'];
const SYSTEM_DIRS = ['/bin', '/usr/bin', '/usr/local/bin', '/opt/homebrew/bin'];
/** The PATH every shell starts with before any profile: what a new shell is proved from, and folders no block needs to add. */
export const SYSTEM_PATH = '/usr/bin:/bin:/usr/sbin:/sbin';
const SECONDS = 30;

const homeOf = (env: Env): string => env['HOME'] || homedir();
const escaped = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** `dirs` go before the PATH a shell already has (Go's own, first); `after`, the folders the language servers were found in, go
 *  after it, so they reach a shell whose own profile does not add them and never come before the user's choice. */
export function pathBlock(dirs: readonly string[], home: string, after: readonly string[] = []): string {
  const named = (list: readonly string[]): string[] => list.map((d) => (d.startsWith(`${home}/`) ? `$HOME${d.slice(home.length)}` : d));
  return `${START}\nexport PATH="${[...named(dirs), '$PATH', ...named(after)].join(':')}"\n${END}\n`;
}

export function withBlock(text: string, block: string): string {
  const without = text.replace(new RegExp(`\\n?${escaped(START)}[\\s\\S]*?${escaped(END)}\\n?`, 'g'), '\n').replace(/\n+$/, '');
  return `${without}${without ? '\n\n' : ''}${block}`;
}

/** The folders a profile's block names after $PATH, as full paths, the ones that are still there. */
function namedAfter(text: string, home: string): string[] {
  const block = new RegExp(`${escaped(START)}\\nexport PATH="([^"]*)"`).exec(text)?.[1]?.split(':') ?? [];
  const at = block.indexOf('$PATH');
  return (at < 0 ? [] : block.slice(at + 1)).map((d) => d.replace(/^\$HOME(?=\/)/, home)).filter((d) => existsSync(d));
}

/** The files each installed shell reads when started as a login shell and as an interactive one: bash reads .bash_profile (or,
 *  when there is none, .profile) at login and .bashrc when interactive; zsh reads .zprofile and .zshrc. */
function shellProfiles(home: string, shells: readonly string[], env: Env): string[] {
  const installed = shells.filter((s) => shellFile(s, env) !== null);
  return [
    ...(installed.includes('bash') ? [existsSync(join(home, '.bash_profile')) ? '.bash_profile' : '.profile', '.bashrc'] : []),
    ...(installed.includes('zsh') ? ['.zprofile', '.zshrc'] : []),
  ];
}

/** The block in every profile that exists and in each file an installed shell reads at login and when interactive, the same in each;
 *  the files written. The folders after $PATH are the language servers of whichever project installed, so a folder any block
 *  already names is kept while it exists: an install in a project with fewer servers never narrows the block (KWB-538). */
export function writePathBlock(dirs: readonly string[], env: Env, shells: readonly string[] = SHELLS, after: readonly string[] = []): string[] {
  const home = homeOf(env);
  const wanted = new Set([...PROFILES.filter((p) => existsSync(join(home, p))), ...shellProfiles(home, shells, env)]);
  const targets = PROFILES.filter((p) => wanted.has(p));
  const texts = targets.map((p) => (existsSync(join(home, p)) ? readFileSync(join(home, p), 'utf8') : ''));
  const kept = [...new Set([...texts.flatMap((t) => namedAfter(t, home)), ...after])].filter((d) => !dirs.includes(d));
  const block = pathBlock(dirs, home, kept);
  targets.forEach((p, i) => writeFileSync(join(home, p), withBlock(texts[i] ?? '', block)));
  return targets.map((p) => join(home, p));
}

/** The shell's program: the user's own login shell when it is this one (Homebrew's bash, not the system's), else the system's. */
const shellFile = (shell: string, env: Env): string | null => {
  const own = env['SHELL'] ?? '';
  if (basename(own) === shell && existsSync(own)) return own;
  return SYSTEM_DIRS.map((d) => join(d, shell)).find((f) => existsSync(f)) ?? null;
};

/** What each new shell (bash and zsh where installed, as a login and as an interactive shell, from a bare PATH) lacks: a program
 *  it cannot find by PATH, or a go first on PATH that is not `goVersion`. [] when every one finds them all. */
export function proveOnPath(programs: readonly string[], env: Env, goVersion: string | null, shells: readonly string[] = SHELLS): string[] {
  const problems: string[] = [];
  if (!shells.some((s) => shellFile(s, env) !== null)) return [`no shell to prove PATH in: none of ${shells.join(', ')} is installed`];
  const script = [...programs.map((p) => `printf '%s=%s\\n' ${p} "$(command -v ${p})"`),
    ...(goVersion ? [`printf 'version=%s\\n' "$(GOTOOLCHAIN=local go env GOVERSION 2>/dev/null)"`] : [])].join('; ');
  // in turn: each probe is its own login shell with its own timeout; at most two shells, read in order
  for (const shell of shells) {
    const file = shellFile(shell, env);
    if (file === null) continue;
    // in turn: the interactive form is tried only to compare with the login form, in that order
    for (const form of ['-lc', '-ic']) {
      const r = spawnSync(file, [form, script], { encoding: 'utf8', timeout: SECONDS * 1000, stdio: ['ignore', 'pipe', 'pipe'],
        env: { HOME: homeOf(env), USER: env['USER'] ?? '', LOGNAME: env['LOGNAME'] ?? '', SHELL: file, TERM: 'dumb', PATH: SYSTEM_PATH } });
      const seen = new Map(r.stdout.split('\n').map((l) => l.split('=')).filter((p) => p.length >= 2).map(([k, ...v]) => [k ?? '', v.join('=')]));
      for (const p of programs) if (!seen.get(p)) problems.push(`a new ${shell} ${form} shell does not find ${p} on PATH`);
      const found = seen.get('version');
      if (goVersion && seen.get('go') && found !== goVersion) problems.push(`a new ${shell} ${form} shell finds ${found || 'a go that does not run'} first on PATH (${seen.get('go')}), not ${goVersion}`);
    }
  }
  return problems;
}
