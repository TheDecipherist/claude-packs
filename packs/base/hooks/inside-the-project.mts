// PreToolUse (Write, Edit, MultiEdit, NotebookEdit, Bash): work for a project happens inside that project, always. Every
// other hook judges only paths inside the project and lets a command that leaves it pass, so a checkout of this repo kept
// beside the project (a worktree made with `git worktree add ../x`, or a clone of the same origin) is outside the kit: no
// law reaches anything written there (KWB-103: a run made ../vsynthgt-W3 and ../vsynthgt-W2 and worked unjudged for hours).
// This hook refuses:
//   - `git worktree add` or `git worktree move` to a path outside the project;
//   - a write into a checkout of this repo that lies outside the project;
//   - a `cd`, `pushd`, `git -C`, `make -C`, `ninja -C` or `cmake --build` into one.
// It also refuses a command that would delete or empty the base worktree or a kept build folder, unless the user asked for it that
// turn (KWB-586, lib/delete-guard.mts), and names an idle built worktree when a new one is asked for (KWB-585, lib/worktree-advice.mts).
// A sibling project (another repo) is never judged here: editing other projects from one session stays allowed.
// A judge on the hook contract (W4): the project, the folder and HOME come from `ctx`; it writes nothing.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bareWords } from './lib/command-prefix.mts';
import { judgeDelete } from './lib/delete-guard.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { commonGitDir, insideProject } from './lib/project.mts';
import { bashOf, git, put, runHook, scratchProject, snapshot, verdicts, writeOf, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook } from './lib/types.d.mts';
import type { GitGuards } from './lib/remote-heads.mts';
import { lastPrompt } from './lib/turn.mts';
import { refuse as refusing, pass, say } from './lib/verdict.mts';
import { worktreeAdvice } from './lib/worktree-advice.mts';
import { writesOf } from './lib/writes.mts';

/** What a judgement is measured from: the project's root, the folder the command runs in, and the caller's HOME. */
interface Where { root: string; cwd: string; home: string | undefined }

const WORKTREE_VALUE_OPTIONS: ReadonlySet<string> = new Set(['-b', '-B', '--reason']);
const homePath = (p: string, home: string | undefined): string => p.replace(/^~(?=\/|$)/, home ?? '~');
const unquote = (w: string): string => w.replace(/^(['"])(.*)\1$/, '$2');

// The repo a checkout belongs to, by its origin URL: host/owner/name, so the SSH and HTTPS forms of one remote agree.
function originOf(dir: string): string | null {
  const common = commonGitDir(dir);
  if (!common) return null;
  try {
    const url = readFileSync(join(common, 'config'), 'utf8').match(/\[remote "origin"\][^[]*?url\s*=\s*(\S+)/)?.[1];
    if (!url) return null;
    return url.replace(/^[a-z+]+:\/\//i, '').replace(/^[^@/]+@/, '').replace(':', '/').replace(/\.git$/, '').toLowerCase();
  } catch {
    return null;
  }
}

// The checkout a path lies in: the nearest folder above it holding a .git, or null.
function checkoutOf(path: string): string | null {
  for (let dir = resolve(path); ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.git'))) return dir;
    if (dirname(dir) === dir) return null;
  }
}

// True when a path is outside the project but inside a checkout of this same repo kept beside it (a checkout that encloses
// the project, the main one a worktree lives in, is not beside it).
function besideTheProject(path: string, at: Where): boolean {
  if (insideProject(at.root, path, at.cwd)) return false;
  const checkout = checkoutOf(path);
  if (!checkout) return false;
  if (insideProject(checkout, at.root, at.cwd)) return false;   // the checkout the project's worktree lives in is the project's (KWB-137)
  const ours = commonGitDir(at.root);
  if (ours && commonGitDir(checkout) === ours) return true;
  const origin = originOf(at.root);
  return origin !== null && originOf(checkout) === origin;
}

const why = (path: string): string => [
  `${path} is a checkout of this project kept outside it.`,
  'Work for a project happens inside that project, always: outside it no hook of the kit judges anything (KWB-103).',
  'A worktree goes in .claude/worktrees/<name>: git worktree add .claude/worktrees/<name> -b <branch> origin/<trunk>.',
].join(' ');

// The folder a git command works in, from its -C options.
function gitFolder(words: readonly string[], here: string, home: string | undefined): { dir: string; next: number } {
  let dir = here;
  let i = 1;
  for (; i < words.length && /^-[Cc]$/.test(words[i] ?? ''); i += 2) if (words[i] === '-C') dir = resolve(dir, homePath(words[i + 1] ?? '.', home));
  return { dir, next: i };
}

// Where `git worktree add|move` puts a worktree, or null for any other git command.
function worktreeTarget(words: readonly string[], i: number): string | null {
  const verb = words[i + 1] ?? '';
  if (words[i] !== 'worktree' || !['add', 'move'].includes(verb)) return null;
  const positional: string[] = [];
  for (let j = i + 2; j < words.length; j += 1) {
    const word = words[j] ?? '';
    if (WORKTREE_VALUE_OPTIONS.has(word)) j += 1;
    else if (!word.startsWith('-')) positional.push(word);
  }
  return (verb === 'add' ? positional[0] : positional[1]) ?? null;
}

// The folders a command works in, and the targets of its worktree commands, each resolved from where it runs.
export function judgeCommand(command: string, at: Where): string | null {
  let here = at.cwd;
  for (const raw of command.split(/&&|\|\||;|\n|\|/)) {
    const words = bareWords(raw.trim().split(/\s+/).filter(Boolean).map(unquote));
    const first = words[0];
    if (first === undefined) continue;
    const from = (p: string): string => resolve(here, homePath(p, at.home));
    const into = (p: string | undefined): string | null => (p && besideTheProject(from(p), at) ? why(from(p)) : null);
    if (first === 'cd' || first === 'pushd') {
      if (words[1]) here = from(words[1]);
      const found = into(words[1]);
      if (found) return found;
    } else if (first === 'make' || first === 'ninja') {
      const c = words.indexOf('-C');
      const found = into(c > 0 ? words[c + 1] : undefined);
      if (found) return found;
    } else if (first === 'cmake' && words[1] === '--build') {
      const found = into(words[2]);
      if (found) return found;
    } else if (first === 'git') {
      const { dir, next } = gitFolder(words, here, at.home);
      if (besideTheProject(dir, at)) return why(dir);
      // A worktree command on another project's repo is that project's business (KWB-104): judge the target only here.
      const target = insideProject(at.root, dir, at.cwd) ? worktreeTarget(words, next) : null;
      if (target && !insideProject(at.root, resolve(dir, homePath(target, at.home)), at.cwd)) return why(resolve(dir, homePath(target, at.home)));
    }
  }
  return null;
}

export const hook: Hook = (event, ctx) => {
  const cwd = event.cwd ?? ctx.cwd;
  const at: Where = { root: ctx.projectDir, cwd, home: ctx.env.HOME };
  const said = (msg: string) => refusing(`BLOCKED by inside-the-project: ${msg}`);
  if (event.tool_name === 'Bash') {
    const command = event.tool_input?.command ?? '';
    const msg = judgeCommand(command, at);
    if (msg) return said(msg);
    const warned = judgeDelete(command, at, () => (event.transcript_path ? lastPrompt(event.transcript_path) : ''), ctx.env);
    if (warned) return refusing(warned);
  }
  for (const w of writesOf(event, cwd, ctx.env)) if (besideTheProject(w.path, at)) return said(why(w.path));
  const advice = worktreeAdvice(event, ctx.projectDir, cwd, ctx.env, (ctx.layout.guards?.['git'] ?? {}) as GitGuards);
  return advice ? say({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: advice } }) : pass;
};

/** A worktree inside the project is the project's: work there passes (the worktree kept beside it is outside the kit, a case
 *  that needs a real `git worktree add` and stays in worktrees.test.mjs). */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a write into the worktree inside the project', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/src/n.ts', content: 'x' }, cwd: '{here}' }, want: 0 },
    { label: 'a worktree added beside the project', event: { tool_name: 'Bash', tool_input: { command: 'git worktree add ../beside-x -b beside-x' }, cwd: '{here}' }, want: 2 },
  ],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const parent = scratchProject({ 'proj/src/a.ts': 'a\n', 'other/b.ts': 'b\n' });
  const proj = join(parent, 'proj');
  git(proj, 'init', '-q');
  git(proj, 'remote', 'add', 'origin', 'git@github.com:Owner/proj.git');
  git(proj, 'add', '.');
  git(proj, 'commit', '-q', '-m', 'one');
  git(proj, 'worktree', 'add', '-q', join(parent, 'proj-W3'), '-b', 'w3');
  git(join(parent, 'other'), 'init', '-q');
  put(join(parent, 'clone/.git/config'), '[remote "origin"]\n\turl = https://github.com/owner/proj.git\n');
  put(join(parent, 'clone/src/c.ts'), 'c\n');
  git(proj, 'worktree', 'add', '-q', join(proj, '.claude/worktrees/in'), '-b', 'in');
  const inner = join(proj, '.claude/worktrees/in');   // a session started in a worktree inside the project (KWB-137)
  const fromInner = (command: string): number | null => runHook(hookFile, inner, bashOf(command, inner)).status;
  git(proj, 'worktree', 'add', '-q', '--detach', join(proj, '.claude/worktrees/base'));   // KWB-586: the base worktree
  put(join(parent, 'yes.jsonl'), '{"type":"user","message":{"role":"user","content":"Delete the base worktree."}}\n');
  put(join(proj, 'tests/read.py'), 'RUNS = ROOT / "build" / "runs-1"\n');   // KWB-598: a tracked test reads a cache in build/
  git(proj, 'add', 'tests/read.py');
  put(join(proj, 'build/runs-1/out.tsv'), 'x');
  put(join(proj, 'build/trial-2/out.tsv'), 'x');
  const before = snapshot(parent);   // the folders as the judge finds them: the rows below must leave them as they are
  const run = (payload: unknown): number | null => runHook(hookFile, proj, payload).status;
  const sh = (command: string): number | null => run(bashOf(command, proj));
  return verdicts('inside-the-project', [
    ['a worktree added beside the project', sh('git worktree add -q ../proj-W2 -b w2 origin/main'), 2],
    ['a worktree added beside it, after a fetch and with git -C', sh('git fetch -q && git -C . worktree add --lock --reason x ../w -b w'), 2],
    ['a worktree moved out of the project', sh('git worktree move .claude/worktrees/w ../w'), 2],
    ['a write into a worktree kept beside the project', run(writeOf(join(parent, 'proj-W3/src/n.ts'))), 2],
    ['a shell write into it', sh(`echo x > ${join(parent, 'proj-W3/src/m.ts')}`), 2],
    ['a cd into it', sh('cd ../proj-W3 && git status'), 2],
    ['git -C into it', sh('git -C ../proj-W3 commit -m x'), 2],
    ['make -C into it', sh('make -C ../proj-W3 all'), 2],
    ['a write into a clone of the same origin beside it', run(writeOf(join(parent, 'clone/src/d.ts'))), 2],
    ['a worktree added inside the project', sh('git worktree add -q .claude/worktrees/w2 -b w2 origin/main'), 0],
    ['work inside the project', run(writeOf(join(proj, 'src/b.ts'))), 0],
    ['a write in another project', run(writeOf(join(parent, 'other/c.ts'))), 0],
    ['a cd into another project', sh('cd ../other && ls'), 0],
    ['a worktree added inside another project (KWB-104)', sh('cd ../other && git worktree add -q .claude/worktrees/w -b w main'), 0],
    ['a worktree added in another project with git -C (KWB-104)', sh('git -C ../other worktree add .claude/worktrees/w -b w'), 0],
    ['a plain command', sh('git status'), 0],
    ['KWB-137: git -C the main checkout from a worktree session inside it', fromInner(`git -C ${proj} status`), 0],
    ['KWB-137: a worktree session still refused a worktree beside the project', fromInner(`git -C ${join(parent, 'proj-W3')} status`), 2],
    ['KWB-586: the base worktree deleted', sh('rm -rf .claude/worktrees/base'), 2],
    ['KWB-586: the base worktree removed by git', sh('git worktree remove --force .claude/worktrees/base'), 2],
    ['KWB-586: an unrelated delete', sh('rm -rf src/a.ts'), 0],
    ['KWB-586: the user asked for it in their own words', run({ ...(bashOf('rm -rf .claude/worktrees/base', proj) as object), transcript_path: join(parent, 'yes.jsonl') }), 0],
    ["KWB-598: a test's input cache deleted", sh('rm -rf build/runs-1'), 2],
    ['KWB-598: the folder over it deleted', sh('rm -rf build'), 2],
    ['KWB-598: build output nothing reads deleted', sh('rm -rf build/trial-2'), 0],
    ['KWB-599: a heredoc writing source that names rmSync and a kept cache', sh("cat > src/w.mts <<'EOF'\nrmSync(join(dir, 'build'));\nrm -rf build\nEOF"), 0],
    ['KWB-599: a program writing such source', sh(`python3 - <<'EOF'\nopen('src/w.mts', 'w').write("rmSync('build')")\nEOF`), 0],
    ['KWB-599: an echo of a delete command', sh('echo "next; rm -rf build" > src/note.txt'), 0],
    ['KWB-599: a heredoc a shell runs still deletes', sh("bash <<'EOF'\nrm -rf build/runs-1\nEOF"), 2],
    ['KWB-599: bash -c still deletes', sh("bash -c 'rm -rf build/runs-1'"), 2],
    ['KWB-599: a program that deletes the cache', sh(`python3 -c "import shutil; shutil.rmtree('build/runs-1')"`), 2],
    ['KWB-599: the refusal prints its id', /refusal id \w+ \(inside-the-project\)/.test(runHook(hookFile, proj, bashOf('rm -rf build/runs-1', proj)).stderr) ? 1 : 0, 1],
    ['a judge writes no file (the write trap)', writtenSince(parent, before).join(','), ''],
  ]);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'inside-the-project', hook, selftest);
