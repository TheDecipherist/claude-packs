// Every tracked text of a project's checkouts, each content once (KWB-617: `clean` asked every one of 200 worktrees in turn, one git
// call each and more, which alone took over a minute). The committed content of every worktree's HEAD is listed by one `rev-list` and
// read by `cat-file`; only a checkout that may hold a change is asked for it, and those files are read from its disk.
//   trackedTexts(checkouts, changedIn, deadline, each)   calls `each` with every text; throws when git fails or the time is spent
import { spawnSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Thrown when the time for a report is spent: what was not read is not known, so nothing that depends on it may go. */
export class OutOfTime extends Error {}

/** The time left of a deadline, as a child's timeout; OutOfTime when none is. */
export function left(deadline: number): number {
  const ms = deadline - Date.now();
  if (ms <= 0) throw new OutOfTime('the time limit is reached');
  return ms;
}

const LARGEST = 4_000_000;
const AT_ONCE = 1000;

function git(cwd: string, args: readonly string[], deadline: number, input = ''): Buffer {
  const r = spawnSync('git', ['--no-optional-locks', ...args], { cwd, input, timeout: Math.min(600_000, left(deadline)), maxBuffer: 1 << 30 });
  left(deadline);
  if (r.status !== 0) throw new Error(`git ${args[0]} failed in ${cwd}: what tracked files name is not known, so no scratch goes`);
  return r.stdout;
}

const binary = (bytes: Buffer): boolean => bytes.subarray(0, 8000).includes(0);
const lines = (bytes: Buffer): string[] => bytes.toString('utf8').split('\n').filter(Boolean);

/** The text files of at most 4 MB in the trees of `heads`, each content once. */
function committed(root: string, heads: readonly string[], deadline: number, each: (text: string) => void): void {
  const objects = lines(git(root, ['rev-list', '--objects', '--no-walk', '--stdin'], deadline, `${heads.join('\n')}\n`)).map((l) => l.slice(0, 40));
  const blobs = lines(git(root, ['cat-file', '--batch-check'], deadline, `${objects.join('\n')}\n`)).map((l) => l.split(' '))
    .filter(([, type, size]) => type === 'blob' && Number(size) <= LARGEST).map(([id]) => id ?? '');
  for (let from = 0; from < blobs.length; from += AT_ONCE) {
    const out = git(root, ['cat-file', '--batch'], deadline, `${blobs.slice(from, from + AT_ONCE).join('\n')}\n`);
    // each record: "<id> blob <size>\n", the bytes, "\n"
    for (let at = 0; at < out.length;) {
      const head = out.indexOf(10, at);
      const size = Number(out.toString('latin1', at, head).split(' ')[2]);
      const bytes = out.subarray(head + 1, head + 1 + size);
      if (!binary(bytes)) each(bytes.toString('utf8'));
      at = head + size + 2;
    }
  }
}

export function trackedTexts(checkouts: readonly string[], changedIn: readonly string[], deadline: number, each: (text: string) => void): void {
  const root = checkouts[0];
  if (root === undefined) return;
  // every worktree's HEAD from one call; a checkout git does not list as one is asked itself
  const listed = lines(git(root, ['worktree', 'list', '--porcelain'], deadline));
  const known = new Set(listed.filter((l) => l.startsWith('worktree ')).map((l) => l.slice('worktree '.length)));
  const heads = new Set(listed.filter((l) => l.startsWith('HEAD ')).map((l) => l.slice('HEAD '.length)).filter((h) => !/^0+$/.test(h)));
  for (const at of checkouts.filter((c) => !known.has(c))) heads.add(git(at, ['rev-parse', 'HEAD'], deadline).toString('utf8').trim());
  if (heads.size) committed(root, [...heads], deadline, each);
  for (const at of changedIn) {
    for (const path of git(at, ['diff', '--name-only', '--relative', '-z', 'HEAD'], deadline).toString('utf8').split('\0').filter(Boolean)) {
      try {
        const file = join(at, path);
        const found = lstatSync(file);
        if (!found.isFile() || found.size > LARGEST) continue;
        const bytes = readFileSync(file);
        if (!binary(bytes)) each(bytes.toString('utf8'));
      } catch { /* gone from the tree */ }
    }
  }
}
