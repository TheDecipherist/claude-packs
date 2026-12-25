// remote-ref: a remote-tracking ref read as the remote's own head, not as the last fetch left it (KWB-514). Every push here goes by
// the token URL, and a push by URL never moves `refs/remotes/<remote>/<branch>`, so a ref named `origin/<branch>` can be hundreds of
// commits old (KF-53: a worktree started 294 commits behind). Where the kit branches from a remote branch or compares with one, it
// asks here first: one `git ls-remote` (the token the guards name, handed as a header: remote-heads.mts), and a fetch into the ref
// only when the two differ. A ref that is not `<remote>/<branch>` of a remote this repo has is not judged.
//   freshRemoteRef(cwd, env, ref, cfg) -> { ref, sha, moved: boolean } | { ref, error } | null    null: not a remote-tracking ref
import { authExtra, gitAt, remoteHeads, urlOf } from './remote-heads.mts';
import type { GitEnv, HeadsOptions } from './remote-heads.mts';
import { gitOut, gitRun } from './git-run.mts';

export interface RefFresh { ref: string; sha: string; moved: boolean }
export interface RefStale { ref: string; error: string }

/** `ref` made level with the remote's own head: asked live (once for the call), fetched into `refs/remotes/<ref>` when the local ref differs. */
export function freshRemoteRef(cwd: string, env: GitEnv, ref: string, cfg: HeadsOptions = {}): RefFresh | RefStale | null {
  const m = ref.match(/^([^/]+)\/(.+)$/);
  if (!m?.[1] || !m[2]) return null;
  const [, remote, branch] = m;
  if (!urlOf(cwd, env, remote, cfg)) return null;
  const look = remoteHeads(cwd, env, remote, { ...cfg, live: true });
  if ('error' in look) return { ref, error: look.error };
  const sha = look.heads.get(branch);
  if (!sha) return { ref, error: `${look.url} has no branch ${branch}` };
  const local = gitOut(['rev-parse', '-q', '--verify', `refs/remotes/${ref}`], gitAt(cwd, env));
  if (local === sha) return { ref, sha, moved: false };
  const fetched = gitRun(['fetch', '-q', look.url, `+refs/heads/${branch}:refs/remotes/${ref}`], gitAt(cwd, env, authExtra(look.url, cfg.tokenVar ?? 'PERSONAL_GITHUB_TOKEN', env)));
  return fetched.ok ? { ref, sha, moved: true } : { ref, error: fetched.stderr.trim().split('\n').pop() || 'git fetch failed' };
}

