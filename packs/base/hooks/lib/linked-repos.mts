// linked-repos: the branches of the repos a project works in besides its own that no trunk holds (KWB-476). git-guard's Stop
// looks only at the project's own branches, so a branch of the reference library with finished work on it (the ESP-4 interpreter,
// work/esp4-interpreter) sat for days, merged nowhere, and no session said so. The linked repos are the reference library
// (REFERENCE_LIBRARY, else $HOME/projects/reference-library, when it is a git repo) and the paths guards.git.linked names. Each is read
// through its own git, locally: no network, no change. The repo the project itself is, is left out.
//   unmergedNote(projectDir, env, cfg) -> null | the note text
import { existsSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';
import { gitLines, gitOut } from './git-run.mts';
import type { GitEnv, GitGuards } from './remote-heads.mts';

/** One linked repo's branches holding commits its trunk lacks: name, the commits ahead, the tip's subject. */
export interface UnmergedBranch { branch: string; ahead: number; subject: string }

const TRUNKS = ['main', 'master'];

/** The linked repos' folders: the library, then guards.git.linked (`~/`, absolute, or relative to the project). */
export function linkedRepos(projectDir: string, env: NonNullable<GitEnv>, cfg: GitGuards): string[] {
  const home = env['HOME'];
  if (!home) return [];   // no home, no library: a planted environment never reads the machine's own
  const named = (cfg.linked ?? []).map((p) => (p.startsWith('~/') ? join(home, p.slice(2)) : isAbsolute(p) ? p : resolve(projectDir, p)));
  const library = env['REFERENCE_LIBRARY'] || join(home, 'projects', 'reference-library');
  const own = resolve(projectDir);
  return [library, ...named].map((p) => resolve(p)).filter((p, i, all) => p !== own && all.indexOf(p) === i && existsSync(join(p, '.git')));
}

/** The local branches of one repo that hold commits its trunk does not: nothing when the repo has no trunk branch. */
export function unmergedBranches(repo: string, env: NonNullable<GitEnv>): UnmergedBranch[] {
  const at = { cwd: repo, env };
  const trunk = TRUNKS.find((t) => gitOut(['rev-parse', '-q', '--verify', `refs/heads/${t}`], at) !== null);
  if (!trunk) return [];
  const found: UnmergedBranch[] = [];
  // only the branches the trunk has not merged, in one call: a Stop asked git twice for each of a library's 83 branches (KWB-536)
  for (const branch of gitLines(['for-each-ref', `--no-merged=refs/heads/${trunk}`, '--format=%(refname:short)', 'refs/heads'], at)) {
    if (TRUNKS.includes(branch)) continue;
    const ahead = Number(gitOut(['rev-list', '--count', `${trunk}..refs/heads/${branch}`], at));
    if (ahead > 0) found.push({ branch, ahead, subject: gitOut(['log', '-1', '--format=%s', `refs/heads/${branch}`], at) ?? '' });
  }
  return found;
}

/** What the end of a session says of the linked repos' unmerged branches, or null when there are none. */
export function unmergedNote(projectDir: string, env: NonNullable<GitEnv>, cfg: GitGuards = {}): string | null {
  const lines: string[] = [];
  for (const repo of linkedRepos(projectDir, env, cfg)) {
    for (const b of unmergedBranches(repo, env)) lines.push(`    ${repo}: ${b.branch}, ${b.ahead} commit(s) its trunk lacks (${b.subject})`);
  }
  return lines.length ? `git-guard: ${lines.length} branch(es) of the repos this project works in are merged nowhere, so their work is not in use. Land or name each one, so none is forgotten (KWB-476):\n${lines.join('\n')}` : null;
}
