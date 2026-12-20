// library-open-work: what the reference library holds that its main does not (KWB-477). A search of the library's main for the
// JUPITER-80 service manual, its chips and its MIDI Implementation found nothing, because they sat on unmerged branches
// (work/jupiter80-chips, work/jupiter80-sources) in the library's own worktrees, and work that existed was nearly converted again.
// The library's search reads main's files; this reads every other place work can be: each worktree of the library
// (`git worktree list`: its uncommitted files too) and each local branch holding commits main lacks (the files that differ from main).
// A library that is no git repo is not read. A file whose path holds a term of the question (case and punctuation ignored) is a hit, named with where it is and that it is not on main.
//   openWork(libraryDir, terms, env) -> OpenHit[]        said(hits) -> the text printed
import { gitLines, gitOut } from '../hooks/lib/git-run.mts';
import type { GitEnv } from '../hooks/lib/remote-heads.mts';

/** One file found away from main: its path, the branch (and worktree) holding it, and whether it is committed there. */
export interface OpenHit { path: string; branch: string; worktree: string | null; committed: boolean }

const TRUNKS = ['main', 'master'];
const squash = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The terms of a chip-search question: its words that are not flags, three characters or more, squashed. */
export const termsOf = (args: readonly string[]): string[] => args.filter((a) => !a.startsWith('-')).flatMap((a) => a.split(/\s+/)).map(squash).filter((t) => t.length >= 3);

function worktrees(dir: string, env: NonNullable<GitEnv>): { path: string; branch: string | null }[] {
  const blocks = (gitOut(['worktree', 'list', '--porcelain'], { cwd: dir, env }) ?? '').split('\n\n');
  return blocks.map((b) => ({ path: b.match(/^worktree (.+)$/m)?.[1] ?? '', branch: b.match(/^branch refs\/heads\/(.+)$/m)?.[1] ?? null })).filter((w) => w.path);
}

/** Every file away from main whose path holds a term: unmerged branches' files, and each worktree's uncommitted files. */
/** null when the library is no git repo with a trunk (nothing to read). */
export function openWork(dir: string, terms: readonly string[], env: NonNullable<GitEnv>): OpenHit[] | null {
  if (terms.length === 0) return [];
  const at = { cwd: dir, env };
  const trunk = TRUNKS.find((t) => gitOut(['rev-parse', '-q', '--verify', `refs/heads/${t}`], at) !== null);
  if (!trunk) return null;
  const wanted = (path: string): boolean => terms.some((t) => squash(path).includes(t));
  const place = new Map(worktrees(dir, env).map((w) => [w.branch, w.path] as const));
  const hits: OpenHit[] = [];
  for (const branch of gitLines(['for-each-ref', '--format=%(refname:short)', 'refs/heads'], at)) {
    if (TRUNKS.includes(branch)) continue;
    for (const path of gitLines(['diff', '--name-only', '--diff-filter=AMR', `${trunk}...refs/heads/${branch}`], at)) {
      if (wanted(path)) hits.push({ path, branch, worktree: place.get(branch) ?? null, committed: true });
    }
  }
  for (const w of worktrees(dir, env)) {
    for (const line of gitLines(['status', '--porcelain', '--untracked-files=all'], { cwd: w.path, env })) {
      const path = line.slice(3).replace(/^.* -> /, '').replace(/^"|"$/g, '');
      if (wanted(path)) hits.push({ path, branch: w.branch ?? '(detached)', worktree: w.path, committed: false });
    }
  }
  return hits;
}

/** What is printed after the library's own answer: each hit with where it is, and the law about it. */
export function said(hits: readonly OpenHit[], trunk = 'main'): string {
  if (hits.length === 0) return 'open branches and worktrees of the library: nothing more matches.\n';
  const lines = hits.map((h) => `  NOT ON ${trunk.toUpperCase()}: ${h.path}  [${h.committed ? 'committed on' : 'uncommitted in'} ${h.branch}${h.worktree ? `, worktree ${h.worktree}` : ''}]`);
  return `open branches and worktrees of the library hold ${hits.length} match(es) that ${trunk} lacks:\n${lines.join('\n')}\n` +
    `A hit here is landed on ${trunk} (merge its branch, commit and push) before it is used; it is never converted or written again.\n`;
}
