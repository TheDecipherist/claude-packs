#!/usr/bin/env node
// Starts a new project beside the current one (KWB-456): the one way an agent makes a project that does not exist yet, because
// stay-inside refuses every write to a folder that is no project, so a new sibling could not even be begun.
//   node .claude/tools/start-project.mjs <name> [--sources <dir>] [--root <dir>] [--packs a,b,c | --like <project>] [--no-kit]
// It makes <root>/<name> (root: the folder holding the current project, the projects folder, unless --root names another), runs
// `git init`, writes a .gitignore (sources/, out/, node_modules/, .env), moves the contents of --sources into <name>/sources/
// and removes the then-empty folder, and commits the .gitignore as the first commit. Then, unless --no-kit, it installs the newest
// published kit into the project (start-project-kit.mts) and commits that as the second. It refuses, loudly and before it makes
// anything: a name with a slash or `..` or outside [a-z0-9][a-z0-9._-]*, a target that exists, a sources folder that is missing,
// is a link or lies inside any project, a sources folder holding the target. A link inside sources is moved as a link, never followed.
// Exit 0 started, 1 refused or failed.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, realpathSync, renameSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { contextOf, isMain } from '../hooks/lib/hook-log.mts';
import { gitRun } from '../hooks/lib/git-run.mts';
import { repoOf } from '../hooks/lib/project.mts';
import { installKit } from './start-project-kit.mts';
import type { KitChoice } from './start-project-kit.mts';

export const IGNORED = ['sources/', 'out/', 'node_modules/', '.env'] as const;
const NAME = /^[a-z0-9][a-z0-9._-]*$/;

export interface Start {
  name: string;
  /** The folder the project is made in; the parent of the current project when absent. */
  root?: string | undefined;
  sources?: string | undefined;
  kit: KitChoice | null;
}

const within = (base: string, path: string): boolean => {
  const rel = relative(base, path);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};
const real = (p: string): string => { try { return realpathSync(p); } catch { return resolve(p); } };

/** Why `name` cannot name a project, or null. */
export function badName(name: string): string | null {
  if (!name) return 'a project name is required';
  if (name.includes('/') || name.includes('\\')) return `${JSON.stringify(name)} has a slash: a name is one folder`;
  if (name.includes('..')) return `${JSON.stringify(name)} has "..": a name stays in its folder`;
  if (!NAME.test(name)) return `${JSON.stringify(name)} must match [a-z0-9][a-z0-9._-]*`;
  return null;
}

/** A moved entry keeps its kind: a link is moved as a link. A different disk copies, then removes the original. */
function move(from: string, to: string): void {
  try { renameSync(from, to); } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EXDEV') throw e;
    cpSync(from, to, { recursive: true, verbatimSymlinks: true, errorOnExist: true });
    rmSync(from, { recursive: true, force: true });
  }
}

/** Every refusal that can be known before anything is made: the lines to say, empty when the start may go on. */
export function refusals(s: Start, project: string): { target: string; sources: string | null; lines: string[] } {
  const lines: string[] = [];
  const bad = badName(s.name);
  if (bad) lines.push(bad);
  const root = s.root ? resolve(s.root) : dirname(real(project));
  const target = join(root, s.name);
  if (!existsSync(root)) lines.push(`${root} does not exist: the project folder is made inside an existing one`);
  else if (!lstatSafe(root)?.isDirectory() && !lstatSafe(real(root))?.isDirectory()) lines.push(`${root} is not a folder`);
  if (!bad && lstatSafe(target)) lines.push(`${target} already exists: a project is never made over what is there`);
  let sources: string | null = null;
  if (s.sources !== undefined) {
    const asked = resolve(s.sources);
    const info = lstatSafe(asked);
    if (!info) lines.push(`${asked} does not exist: there is nothing to move`);
    else if (info.isSymbolicLink()) lines.push(`${asked} is a link: name the folder it leads to, a link is never followed`);
    else if (!info.isDirectory()) lines.push(`${asked} is not a folder`);
    else {
      sources = real(asked);
      if (repoOf(join(sources, 'x')) !== null) lines.push(`${asked} lies inside a project (a git repository): sources are taken from outside every project`);
      if (within(sources, resolve(real(root), s.name)) || within(sources, real(project))) lines.push(`${asked} holds the new project or the current one: it cannot be moved into itself`);
    }
  }
  return { target, sources, lines };
}

const lstatSafe = (p: string): ReturnType<typeof lstatSync> | null => { try { return lstatSync(p); } catch { return null; } };

/** Starts the project. `project` is the current project (its parent is the default root). Its lines go to `say`. Returns the exit code. */
export function startProject(s: Start, project: string, say: (line: string) => void): number {
  const { target, sources, lines } = refusals(s, project);
  if (lines.length) { for (const l of lines) say(`start-project: ${l}`); say('start-project: refused, nothing made'); return 1; }
  mkdirSync(target);
  const git = (...args: string[]): string => {
    const r = gitRun(args, { cwd: target, env: process.env });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${(r.stderr || r.stdout).trim()}`);
    return r.stdout.trim();
  };
  try {
    git('init', '-q', '-b', 'main');
    writeFileSync(join(target, '.gitignore'), `${IGNORED.join('\n')}\n`);
    if (sources) {
      mkdirSync(join(target, 'sources'));
      for (const name of readdirSync(sources)) move(join(sources, name), join(target, 'sources', name));
      try { rmdirSync(sources); } catch { say(`start-project: ${sources} is not empty after the move and was left`); }
    }
    git('add', '.gitignore');
    git('commit', '-q', '-m', `Start ${s.name}: .gitignore (sources/, out/, node_modules/, .env)`, '--', '.gitignore');
  } catch (e) {
    say(`start-project: ${(e as Error).message}`);
    say(`start-project: stopped; ${target} holds what was done so far`);
    return 1;
  }
  say(`start-project: made ${target}`);
  say(`start-project: first commit ${git('rev-parse', '--short', 'HEAD')}${sources ? `, sources moved to ${join(target, 'sources')}` : ''}`);
  if (!s.kit) return 0;
  const kit = installKit(target, s.kit, say);
  if (kit !== 0) say(`start-project: the kit install failed; ${target} keeps its first commit and no second one was made`);
  return kit;
}

interface Parsed { start: Start | null; error: string }

/** The command line: `<name>` and the flags. */
export function parseArgs(argv: readonly string[]): Parsed {
  const value: Record<string, string[]> = {};
  const flags = new Set<string>();
  const positional: string[] = [];
  const takes = new Set(['--sources', '--root', '--packs', '--like', '--kit-from']);
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i] ?? '';
    if (takes.has(a)) {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) return { start: null, error: `${a} needs a value` };
      (value[a] ??= []).push(v);
      i += 1;
    } else if (a === '--no-kit') flags.add(a);
    else if (a.startsWith('--')) return { start: null, error: `unknown flag ${a}` };
    else positional.push(a);
  }
  if (positional.length !== 1) return { start: null, error: 'usage: node .claude/tools/start-project.mjs <name> [--sources <dir>] [--root <dir>] [--packs a,b,c | --like <project>] [--no-kit]' };
  if (value['--packs'] && value['--like']) return { start: null, error: '--packs and --like name the packs two ways: give one' };
  const kit: KitChoice | null = flags.has('--no-kit') ? null : {
    packs: value['--packs']?.[0]?.split(',').filter(Boolean) ?? null,
    like: value['--like']?.[0] ?? null,
    from: value['--kit-from'] ?? [],
  };
  return { start: { name: positional[0] ?? '', root: value['--root']?.[0], sources: value['--sources']?.[0], kit }, error: '' };
}

if (isMain(import.meta.url)) {
  const ctx = contextOf();
  const { start, error } = parseArgs(process.argv.slice(2));
  if (!start) { process.stdout.write(`start-project: ${error}\n`); process.exitCode = 1; }
  else process.exitCode = startProject(start, ctx.projectDir, (l) => process.stdout.write(`${l}\n`));
}
