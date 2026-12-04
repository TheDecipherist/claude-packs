// The key of a look's drawing code (moved from look-gate.mts, KWB-394: tools/look-stop.mts reads it, and an install may hold look-gate
// back): a hash of each file's mode, blob and path, so it moves only when that code does. The one hash here is sha256, kept: every
// key a report already holds was made with it.
//   codeKey(root, env, look, ref, tree?) -> the key at a ref     workingKey(root, env, look) -> the key as the working tree holds it
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gitOut } from './git-run.mts';
import { matchesAny } from './glob.mts';
import { sha256 } from './hash.mts';
import type { Env, Look } from './types.d.mts';

const git = (root: string, env: Env, ...args: string[]): string | null => gitOut(args, { cwd: root, env });

/** The key of a look's drawing code at `ref`: a hash of each file's mode, blob and path, so it moves only when that code does.
 *  `tree` is the ref's `ls-tree -r` when the caller has it (one read serves every look: KWB-247). */
export function codeKey(root: string, env: Env, look: Look, ref: string, tree?: string): string {
  const rows = (tree ?? git(root, env, 'ls-tree', '-r', ref) ?? '').split('\n').filter((r) => matchesAny(r.slice(r.indexOf('\t') + 1), look.code ?? []));
  return sha256(rows.join('\n'), 16);
}

/** The working tree's look files as `git ls-tree -r` prints them (mode, blob, hash, path), tracked or not, deleted ones left out:
 *  the key `--key` prints before a commit is the key the landing gate reads from the commit (KWB-355: a new look file not yet
 *  committed left the key as it was). */
function workingRows(root: string, env: Env, look: Look): string {
  const files = (git(root, env, 'ls-files', '--cached', '--others', '--exclude-standard') ?? '').split('\n')
    .filter((f) => f && matchesAny(f, look.code ?? []) && existsSync(join(root, f)));
  const shas = files.length ? (git(root, env, 'hash-object', '--', ...files) ?? '').split('\n') : [];
  return files.map((f, i) => `${(statSync(join(root, f)).mode & 0o111) ? '100755' : '100644'} blob ${shas[i] ?? ''}\t${f}`).sort((a, b) => {
    const [pa = '', pb = ''] = [a.split('\t')[1], b.split('\t')[1]];
    return pa < pb ? -1 : pa > pb ? 1 : 0;
  }).join('\n');
}

/** The key of a look's code as the working tree holds it, committed or not: what `--key` prints, and what app-proof compares a
 *  report with before a tick. */
export const workingKey = (root: string, env: Env, look: Look): string => codeKey(root, env, look, 'HEAD', workingRows(root, env, look));
