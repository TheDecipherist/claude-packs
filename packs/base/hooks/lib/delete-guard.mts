// delete-guard: a command that would delete or empty the base worktree or a build folder of the reuse pool is refused with a plain
// warning of what it costs (KWB-586), and so is one that reaches a test's input cache (lib/kept-caches.mts, KWB-598). Deliberate: the user asks for it in their own prompt that turn. Judged by inside-the-project.
// Scratch and a test's output inside a build folder cost no build, so they pass (lib/spare-output.mts, KWB-650).
//   deletedPaths(command, cwd, home)     each path a command deletes or empties
//   judgeDelete(command, at, prompt)     the warning, or null
import { existsSync, readdirSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { bareWords } from './command-prefix.mts';
import { folderSizes, gigabytes, listWorktrees } from './disk.mts';
import { readText } from './files.mts';
import { cacheFinder } from './kept-caches.mts';
import type { Kept } from './kept-caches.mts';
import { scan } from './program-read.mts';
import { programOf, programWrites } from './program-writes.mts';
import { reaches, recordingsOf } from './recordings.mts';
import type { Program } from './program-writes.mts';
import { commonGitDir, real } from './project.mts';
import { baseTree, reusePool } from './reuse-pool.mts';
import type { Pooled } from './reuse-pool.mts';
import { commandsWithInput } from './shell-lex.mts';
import { spared } from './spare-output.mts';
import type { Env } from './types.d.mts';

/** A path with `*` in a segment, as the paths that exist there; a plain path as it is. */
function expand(path: string): string[] {
  if (!path.includes('*')) return [path];
  let found = ['/'];
  for (const part of path.split('/').filter(Boolean)) {
    const like = new RegExp(`^${part.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`);
    found = found.flatMap((dir) => {
      if (!part.includes('*')) return [join(dir, part)];
      try { return readdirSync(dir).filter((n) => like.test(n)).map((n) => join(dir, n)); } catch { return []; }
    }).filter((p) => existsSync(p));
  }
  return found;
}

interface Call { verb: string; args: string[]; raw: string }

/** The folder a `-C <dir>` of make or ninja names, else the one it runs in. */
const atFlag = (args: readonly string[]): string => (args.includes('-C') ? args[args.indexOf('-C') + 1] ?? '.' : '.');

/** What one program deletes or empties, as the words it names them by. */
function removes({ verb, args, raw }: Call): string[] {
  const operands = args.filter((w) => !w.startsWith('-'));
  if (verb === 'rm' || verb === 'rmdir' || verb === 'trash') return operands;
  if (verb === 'mv') return operands.slice(0, -1);
  if (verb === 'find' && (args.includes('-delete') || /-exec(dir)?\s+(\S*\/)?rm\b/.test(raw))) {
    const first = args.findIndex((w) => w.startsWith('-') || w === '(');
    return args.slice(0, Math.max(first, 0));
  }
  if (verb === 'ninja' && /-t\s+clean\b/.test(raw)) return [atFlag(args)];
  if (verb === 'make' && operands.includes('clean')) return [atFlag(args)];
  if (verb === 'cmake' && args[0] === '--build' && (args.includes('--clean-first') || /(--target|-t)\s+clean\b/.test(raw))) return [args[1] ?? '.'];
  return [];
}

const SHELLS = /^(sh|bash|zsh|dash|ksh)$/;
const DELETES = /\b(rmtree|rmSync|rm_rf|remove_tree)\b/;

/** The script a shell is handed to run: its `-c` text, or its stdin when it names no script file. */
function shellText(args: readonly string[], input: string | null): string | null {
  const c = args.findIndex((a) => /^-[a-z]*c$/.test(a));
  if (c >= 0) return args[c + 1] ?? null;
  return args.every((a) => a.startsWith('-')) ? input : null;
}

/** What an inline program deletes: each delete call whose path is read, and, where its code (never a string in it) calls a tree
 *  delete, each quoted path of a worktree or a build folder. Source text a program only writes is a string, so it is not code. */
function programDeletes(program: Program, at: (p: string) => string): string[] {
  const known = programWrites(program, at, readText).filter((w) => w.op === 'delete').map((w) => w.path);
  const { code, lits } = scan(program.code, program.lang);
  if (!DELETES.test(code)) return known;
  return [...known, ...lits.filter((l): l is string => l !== null && !l.includes('\n') && /worktrees|out|build/.test(l)).map(at)];
}

/** Each path a command deletes or empties, read from the commands it runs: never from text it writes to a file (KWB-599). */
export function deletedPaths(command: string, cwd: string, home: string | undefined, depth = 0): string[] {
  const found: string[] = [];
  let here = cwd;
  const from = (p: string, dir: string): string => resolve(dir, p.replace(/^~(?=\/|$)/, home ?? '~'));
  const add = (paths: readonly string[], dir: string): void => { for (const p of paths) found.push(...expand(from(p, dir))); };
  for (const { words, input } of commandsWithInput(command)) {
    const [word, ...args] = bareWords(words);
    if (word === undefined) continue;
    const verb = basename(word);
    if (verb === 'cd' || verb === 'pushd') { if (args[0]) here = from(args[0], here); continue; }
    if (SHELLS.test(verb)) {
      const script = depth < 3 ? shellText(args, input) : null;
      if (script !== null) found.push(...deletedPaths(script, here, home, depth + 1));
      continue;
    }
    const program = programOf(verb, args, input);
    if (program) { add(programDeletes(program, (p) => from(p, here)), here); continue; }
    if (verb !== 'git') { add(removes({ verb, args, raw: [verb, ...args].join(' ') }), here); continue; }
    let dir = here;
    let i = 0;
    for (; args[i] === '-C' || args[i] === '-c'; i += 2) if (args[i] === '-C') dir = from(args[i + 1] ?? '.', dir);
    const [sub, ...rest] = args.slice(i);
    const named = rest.filter((w) => !w.startsWith('-'));
    if (sub === 'worktree' && (rest[0] === 'remove' || rest[0] === 'move')) add(named.slice(1, 2), dir);
    if (sub === 'clean' && rest.some((a) => /^-[a-z]*[xX]/.test(a))) add(named.length ? named : ['.'], dir);
  }
  return found;
}

const under = (child: string, parent: string): boolean => child === parent || child.startsWith(`${parent}/`);

/** The kept worktrees a deletion reaches: the path holds the worktree or a build folder of it, or lies inside a build folder. */
function reached(path: string, pool: readonly Pooled[], env: Env): Pooled[] {
  const at = real(path);
  return pool.filter((w) => {
    const tree = real(w.tree);
    const built = w.built.map((f) => real(f));
    if (under(tree, at)) return true;
    return built.some((f) => under(f, at) || under(at, f)) && !spared(at, tree, built, env);
  });
}

// The user's own words for it: a request to delete, not a question and not a "do not"
const ASKS = /\b(?:delete|remove|clear|wipe|empty)\b[^.?!\n]{0,60}\b(?:base (?:worktree|build)|reuse pool|warm build folders?)\b/i;
const ASKS_CACHE = /\b(?:delete|remove|clear|wipe|empty)\b[^.?!\n]{0,60}\b(?:test|input|run)s?[ -]caches?\b/i;
const asked = (prompt: string, asks: (sentence: string) => boolean): boolean => prompt.split(/(?<=[.?!\n])\s*/)
  .some((s) => asks(s) && !/\?\s*$/.test(s) && !/\b(?:don'?t|do not|never|not|without)\b/i.test(s));
export const askedToDelete = (prompt: string): boolean => asked(prompt, (s) => ASKS.test(s));
/** The user asked for a test cache to go: by those words, or by a delete word and each folder's own name. */
const askedForCache = (prompt: string, names: readonly string[]): boolean => asked(prompt,
  (s) => ASKS_CACHE.test(s) || (/\b(?:delete|remove|clear|wipe|empty)\b/i.test(s) && names.every((n) => s.includes(n))));

/** The test caches a deletion reaches: the path holds one, or lies inside one. Only checkouts whose build/ or out/ it touches are read. */
function cachesReached(main: string, targets: readonly string[], env: Env): Kept[] {
  const paths = targets.map((t) => real(t));
  const touched = [main, ...listWorktrees(main)].filter((c) => ['build', 'out'].some((root) => {
    const at = real(join(c, root));
    return existsSync(at) && paths.some((p) => under(p, at) || under(at, p));
  }));
  const find = cacheFinder(main, env);
  return touched.flatMap(find).filter((k) => !k.evidence && paths.some((p) => under(p, real(k.path)) || under(real(k.path), p)));
}

function cacheWarning(main: string, caches: readonly Kept[], env: Env): string {
  const sizes = folderSizes(caches.map((c) => c.path), env, 4000);
  return [
    "BLOCKED by inside-the-project: this would delete a test's input cache:",
    ...caches.map((c) => `  ${relative(real(main), real(c.path))} (${sizes.has(c.path) ? gigabytes(sizes.get(c.path) ?? 0) : 'size not measured'}): ${c.why}`),
    'Tell the user in plain words: making it again can take hours, and the tests that read it fail or skip until then. It is not "pure cache".',
    'To delete it anyway, the user says so in their own prompt, for example "delete the test cache".',
  ].join('\n');
}

export function judgeDelete(command: string, at: { root: string; cwd: string; home: string | undefined }, prompt: () => string, env: Env): string | null {
  if (!/\b(rm|rmdir|trash|mv|find|ninja|make|cmake|git|rmtree|rmSync|rm_rf|remove_tree)\b/.test(command)) return null;
  const targets = deletedPaths(command, at.cwd, at.home);
  if (!targets.length) return null;
  const common = commonGitDir(at.root);
  if (!common) return null;
  const main = dirname(resolve(at.root, common));
  // the recordings folder is never emptied by a command (KWB-641)
  const recordings = recordingsOf(main, at.home);
  const taken = targets.filter((t) => reaches(t, recordings));
  if (taken.length && !asked(prompt(), (s) => /\b(?:delete|remove|clear|wipe|empty)\b[^.?!\n]{0,60}\brecordings?\b/i.test(s))) {
    return `BLOCKED by inside-the-project: this would delete recordings (${recordings}): ${taken.join(', ')}. They cannot all be made again. ` +
      'To delete them anyway, the user says so in their own prompt, for example "delete the recordings".';
  }
  const pool = reusePool(main);
  const hit = [...new Set(targets.flatMap((t) => reached(t, pool.filter((w) => w.kept), env)))];
  const reachedCaches = cachesReached(main, targets, env);
  if (!hit.length && !reachedCaches.length) return null;
  const words = prompt();
  const refused = askedForCache(words, reachedCaches.map((c) => basename(c.path))) ? [] : reachedCaches;
  if (!hit.length || askedToDelete(words)) return refused.length ? cacheWarning(main, refused, env) : null;
  const sizes = folderSizes(hit.flatMap((w) => w.built), env, 4000);
  const held = [...sizes.values()].reduce((a, b) => a + b, 0);
  const base = real(baseTree(main));
  const beyond = pool.filter((w) => !w.kept).reverse().slice(0, 5).map((w) => relative(main, w.tree));
  return [
    `BLOCKED by inside-the-project: this would delete or empty ${hit.map((w) => (real(w.tree) === base ? `the base worktree (${basename(w.tree)})` : relative(main, w.tree))).join(', ')}.`,
    'Tell the user in plain words: deleting the base worktree or a kept build folder, even to free disk space, makes every build start over from nothing',
    `(a full rebuild in every worktree) until it is built again. ${held ? `Its build folders hold ${gigabytes(held)}.` : 'Its size was not measured here.'} A build folder is not "pure cache" when the next build would reuse it.`,
    beyond.length ? `Delete this instead, oldest first: the build folders beyond the reuse pool: ${beyond.join(', ')} (kit.mjs worktree prune-builds --dry-run).`
      : 'No build folder lies beyond the reuse pool, so there is none to delete oldest first: look for space outside the worktrees, and raise the compiler cache.',
    'To delete it anyway, the user says so in their own prompt, for example "delete the base worktree" or "clear the reuse pool".',
  ].join('\n');
}
