// One clean of a project at a time (KWB-617): a second one reads and deletes under the first, and a forgotten one was left running for
// 11 hours while nothing said so. The lock is a file in the repository's git folder holding the pid; a dead holder's is taken over.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';

/** `by` is the pid that holds it, or null when this process does and `release` gives it back. */
export interface CleanHold { by: number | null; release: () => void }

const alive = (pid: number): boolean => {
  try { process.kill(pid, 0); return true; } catch (err) { return (err as NodeJS.ErrnoException).code === 'EPERM'; }
};

export function holdClean(main: string, name = 'clean'): CleanHold {
  const common = gitRun(['rev-parse', '--git-common-dir'], { cwd: main, env: process.env, timeoutMs: 30_000 }).stdout.trim();
  if (!common) return { by: null, release: () => {} };
  const path = join(resolve(main, common), `claude-packs-${name}.lock`);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      writeFileSync(path, String(process.pid), { flag: 'wx' });
      return { by: null, release: () => rmSync(path, { force: true }) };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err;
    }
    let holder = 0;
    try { holder = Number(readFileSync(path, 'utf8')); } catch { /* released meanwhile: taken on the next round */ }
    if (holder > 0 && alive(holder)) return { by: holder, release: () => {} };
    rmSync(path, { force: true });
  }
  return { by: 0, release: () => {} };
}

/** The same lock, waited for: one `worktree add` judges and switches an idle worktree at a time, or two adds started together both take
 *  the one they both saw idle (KWB-634). Gives up after `ms`, then `by` names the holder. */
export function waitHold(main: string, name: string, ms: number): CleanHold {
  const until = Date.now() + ms;
  for (;;) {
    const hold = holdClean(main, name);
    if (hold.by === null || Date.now() >= until) return hold;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  }
}
