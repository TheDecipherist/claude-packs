// The queue's tools (buildq, governed, load) come in the newest kit the repository holds (KWB-694, vsynthgt KF-1943). A kit update
// reaches the main checkout; a worktree on an older branch keeps its own copy, and with it every fault of the queue since fixed: a
// one-file rebuild run through a worktree's 2.1.54 buildq waited 646 s behind test runs that 2.1.60 lets it pass.
//   newerQueueTool(tool) -> the main checkout's same tool when its kit is newer than the one beside `tool`, else null
//   swapQueueTools(command, cwd, home) -> the shell line with every older queue tool it runs swapped for the newer, or null
import { existsSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { lockVersion } from './kit-version.mts';
import { commonGitDir, real } from './project.mts';
import { commandsIn } from './shell-lex.mts';

const QUEUE_TOOL = /(?:^|\/)\.claude\/tools\/(?:buildq|governed|load)\.mjs$/;

/** Whether kit version `a` is later than `b`, number by number. */
function later(a: string, b: string): boolean {
  const [x, y] = [a, b].map((v) => v.split('.').map((part) => Number.parseInt(part, 10) || 0));
  for (let i = 0; i < 3; i += 1) {
    const diff = (x?.[i] ?? 0) - (y?.[i] ?? 0);
    if (diff !== 0) return diff > 0;
  }
  return false;
}

export function newerQueueTool(tool: string): string | null {
  const root = resolve(dirname(tool), '..', '..');
  const own = lockVersion(root);
  const common = own === null ? null : commonGitDir(root);
  if (own === null || common === null) return null;
  const main = dirname(common);
  const theirs = real(root) === real(main) ? null : lockVersion(main);
  const newer = join(main, '.claude', 'tools', basename(tool));
  return theirs !== null && later(theirs, own) && existsSync(newer) ? newer : null;
}

/** A path as it goes where `word` stood: quoted when it needs it and the line did not quote the word itself. */
const asWord = (path: string, quoted: boolean): string => (quoted || /^[\w./+@-]+$/.test(path) ? path : `'${path.replaceAll("'", "'\\''")}'`);

export function swapQueueTools(command: string, cwd: string, home: string): string | null {
  let out = command;
  let from = 0;
  for (const run of commandsIn(command, cwd, home)) {
    const word = run.words.find((w) => QUEUE_TOOL.test(w));
    if (word === undefined) continue;
    const newer = newerQueueTool(resolve(run.cwd, word));
    const at = out.indexOf(word, from);
    if (newer === null || at < 0) continue;
    const text = asWord(newer, /["']/.test(out[at - 1] ?? ''));
    out = out.slice(0, at) + text + out.slice(at + word.length);
    from = at + text.length;
  }
  return out === command ? null : out;
}
