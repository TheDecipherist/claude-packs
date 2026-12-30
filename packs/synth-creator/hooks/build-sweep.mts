// build-sweep (SessionStart, SubagentStop): an agent worktree's build trees are removed once the worktree has gone quiet, and only
// where the project has said yes; until then it says what it would take.
//
// The user, 2026-11-01: "we should make [something] in claude-packs that automatically removes old build artifacts that are no
// longer needed". Every agent works in its own worktree under .claude/worktrees and builds the whole project there (3 to 15 GB);
// nothing removed them after the agent's work was merged, and two projects filled a 2 TB disk (283 GB in 88 worktrees and
// 642 GB in 178), until every command failed with ENOSPC.
//
// What goes (KWB-640, after a sweep took whole out/ folders, recorded captures with them): only a BUILD TREE (lib/sweep-trees.mts:
// a folder with CMakeCache.txt, build.ninja or the like) inside the build output (layout.json "buildOutput", default build/**) of
// a worktree under .claude/worktrees that has been quiet for QUIET_MIN: no source file at depth 3 or less changed, and nothing
// written at the top of its build folder. Never scratch, evidence or a tracked file, never the main checkout's build, never the
// base worktree or the reuse pool `kit.mjs worktree add` builds in (KWB-586), never the worktree with the newest build, never one
// named in layout.json "keepWorktrees". It removes only where layout.json says "guards": { "disk": { "sweep": true } }: switched on
// by an update, it changes nothing and says what it would take. Each removal is a line of .claude/logs/build-sweep.jsonl.
//   node build-sweep.mjs                 the hook (reads the event on stdin; sweeps in the background)
//   node build-sweep.mjs --now [--dry-run]   sweep this project now and say what went (a dry run until the project says yes)
//   node build-sweep.mjs --selftest
// On the hook contract (typescript order W4): a recorder (it deletes build folders, in a child of its own, and refuses nothing).
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync, statSync, statfsSync, utimesSync } from 'node:fs';
import type { Dirent } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { put, readText } from './lib/files.mts';
import { appendRotated, isMain, projectRoot, runAsHook } from './lib/hook-log.mts';
import { toJson } from './lib/json.mts';
import { readLayout, scratchFolder } from './lib/layout.mts';
import { poolConfig, reusePool } from './lib/reuse-pool.mts';
import { runHook, scratchProject, verdicts } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import { buildTreesIn } from './lib/sweep-trees.mts';
import type { Env, Hook, VerdictRow } from './lib/types.d.mts';
import { pass, say } from './lib/verdict.mts';

/** How long a worktree must be quiet before its build goes (BUILD_SWEEP_QUIET_MIN, minutes), and the free space below which the session is told. */
export const quietMinOf = (env: Env): number => Number(env['BUILD_SWEEP_QUIET_MIN'] ?? 120);
export const lowGbOf = (env: Env): number => Number(env['BUILD_SWEEP_LOW_GB'] ?? 40);

/** worktrees a project never sweeps (layout.json "keepWorktrees": names under .claude/worktrees, e.g. the build the user plays) */
export function keptNames(root: string): string[] {
  const kept = readLayout(root)['keepWorktrees'];
  return Array.isArray(kept) ? kept.filter((n): n is string => typeof n === 'string') : [];
}

export const LOG = '.claude/logs/build-sweep.jsonl';

/** Whether the project has said the sweep may remove: layout.json "guards": { "disk": { "sweep": true } }. */
export function saidYes(root: string): boolean {
  const disk = readLayout(root).guards?.['disk'] as { sweep?: unknown } | undefined;
  return disk?.sweep === true;
}

const buildGlobs = (root: string): string[] => {
  const out = readLayout(root)['buildOutput'];
  return Array.isArray(out) ? out.filter((g): g is string => typeof g === 'string') : ['build/**'];
};

/** the top-level folder name patterns of the build output, from layout.json "buildOutput" (default build/**) */
export function buildNames(root: string): RegExp[] {
  return buildGlobs(root).map((g) => g.split('/')[0] ?? '').filter((n) => n && n !== '**')
    .map((n) => new RegExp(`^${n.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`));
}

const entriesOf = (dir: string): Dirent[] => { try { return readdirSync(dir, { withFileTypes: true }); } catch { return []; } };
const mtimeOf = (path: string): number => { try { return statSync(path).mtimeMs; } catch { return 0; } };

// the newest change in a worktree: its source files to depth 3 (build folders and .git left out), and the top of each build folder
function lastChange(dir: string, isBuild: (name: string) => boolean): number {
  let newest = 0;
  const visit = (d: string, depth: number): void => {
    for (const e of entriesOf(d)) {
      const p = join(d, e.name);
      if (depth === 0 && isBuild(e.name)) {
        if (!e.isDirectory()) continue;
        for (const f of entriesOf(p)) newest = Math.max(newest, mtimeOf(join(p, f.name)));
        continue;
      }
      if (e.name === '.git' || e.name === 'node_modules') continue;
      const t = mtimeOf(p);
      if (t === 0) continue;
      newest = Math.max(newest, t);
      if (e.isDirectory() && depth < 2) visit(p, depth + 1);
    }
  };
  visit(dir, 0);
  return newest;
}

function sizeGb(p: string): number {
  try { return Number(execFileSync('du', ['-sk', p], { encoding: 'utf8', timeout: 120000 }).split('\t')[0]) / 1048576; } catch { return 0; }
}

/** What a sweep needs: the time it judges quiet against (ms), how long is quiet (minutes), and whether to only say. */
export interface SweepOptions { now: number; quietMin: number; dryRun?: boolean; measure?: (path: string) => number }
/** One build folder that went (or would go, with dryRun). */
export interface Swept { worktree: string; folder: string; gb: number }

/** sweep a project's quiet worktrees; returns what went (or would go, with dryRun) */
export function sweep(root: string, { now, quietMin, dryRun = false, measure = sizeGb }: SweepOptions): Swept[] {
  const wts = join(root, '.claude/worktrees');
  if (!existsSync(wts)) return [];
  const isBuild = (n: string): boolean => buildNames(root).some((r) => r.test(n));
  const quiet = (name: string): boolean => now - lastChange(join(wts, name), isBuild) >= quietMin * 60000;
  const gone: Swept[] = [];
  // the base worktree and the reuse pool are never swept: the next task builds in them (KWB-586)
  const pool = reusePool(root).filter((w) => w.kept).map((w) => basename(w.tree));
  const keep = new Set([...keptNames(root), poolConfig(root).base, ...pool]);
  // the newest finished build (of the quiet worktrees) is always kept: the one the user is most likely to open (a sweep once removed
  // the build being played); a worktree still being worked on is kept anyway
  const newestBuild = (name: string): number => {
    const dir = join(wts, name);
    return Math.max(0, ...entriesOf(dir).filter((b) => b.isDirectory() && isBuild(b.name)).flatMap((b) => [mtimeOf(join(dir, b.name)), ...entriesOf(join(dir, b.name)).map((f) => mtimeOf(join(dir, b.name, f.name)))]));
  };
  const built = entriesOf(wts).filter((w) => w.isDirectory()).map((w) => ({ name: w.name, t: newestBuild(w.name) }))
    .filter((w) => w.t > 0 && quiet(w.name)).sort((a, b) => b.t - a.t);
  const newest = built[0];
  if (newest) keep.add(newest.name);
  for (const w of entriesOf(wts)) {
    if (!w.isDirectory() || keep.has(w.name) || !quiet(w.name)) continue;
    const dir = join(wts, w.name);
    const tops = entriesOf(dir).filter((b) => b.isDirectory() && isBuild(b.name)).map((b) => b.name);
    for (const tree of buildTreesIn(dir, tops, buildGlobs(root), scratchFolder(readLayout(root)))) {
      const p = join(dir, tree);
      const gb = measure(p);
      gone.push({ worktree: w.name, folder: tree, gb });
      if (dryRun) continue;
      rmSync(p, { recursive: true, force: true });
      appendRotated(root, LOG, `${toJson({ t: new Date(now).toISOString(), worktree: w.name, folder: tree, gb: Number(gb.toFixed(2)) })}\n`);
    }
  }
  return gone;
}

function freeGb(root: string): number {
  try { const s = statfsSync(root); return (s.bavail * s.bsize) / 1e9; } catch { return Infinity; }
}

/** What `--now` prints: each folder that went and the totals. */
export function sweepReport(gone: readonly Swept[], dry: boolean, free: number): string[] {
  return [
    ...gone.map((g) => `${dry ? 'would remove' : 'removed'} .claude/worktrees/${g.worktree}/${g.folder} (${g.gb.toFixed(1)} GB)`),
    `build-sweep: ${gone.length} build folder(s), ${gone.reduce((a, g) => a + g.gb, 0).toFixed(1)} GB ${dry ? 'would go' : 'freed'}; ${free.toFixed(0)} GB free`,
  ];
}

/** What a project that has not said yes is told at a session's start: the folders it would take, sizes by `--now`. */
function wouldTake(root: string, env: Env): string {
  const found = sweep(root, { now: Date.now(), quietMin: quietMinOf(env), dryRun: true, measure: () => 0 });
  if (found.length === 0) return '';
  return `build-sweep removes nothing until this project says yes (layout.json "guards": { "disk": { "sweep": true } }). It would take ` +
    `${found.length} build tree(s) of quiet worktrees:\n${found.slice(0, 20).map((g) => `  .claude/worktrees/${g.worktree}/${g.folder}`).join('\n')}\n` +
    'With their sizes: node .claude/hooks/build-sweep.mjs --now --dry-run\n';
}

export const hook: Hook = (event, ctx) => {
  if (!saidYes(ctx.projectDir)) {
    const words = event.hook_event_name === 'SessionStart' ? wouldTake(ctx.projectDir, ctx.env) : '';
    return words ? say(words) : pass;
  }
  // the sweep runs on its own, so a session's start or an agent's stop never waits on a large delete
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--now'], { cwd: ctx.projectDir, detached: true, stdio: 'ignore', env: { ...ctx.env } });
  child.unref();
  const free = freeGb(ctx.projectDir);
  const low = lowGbOf(ctx.env);
  if (event.hook_event_name === 'SessionStart' && free < low) {
    return say(`build-sweep: the disk has ${free.toFixed(0)} GB free (under ${low}). Quiet agent worktrees' builds are being removed; ` +
      'if it stays low, see what else holds the space before starting agents that build.\n');
  }
  return pass;
};

/** A session starting in a worktree sweeps in the background and refuses nothing. */
export const worktreeCase: WorktreeCase = {
  steps: [{ label: 'a SessionStart from the worktree', event: { hook_event_name: 'SessionStart', cwd: '{wt}' }, want: 0 }],
};

const HOUR = 3600e3;
const MIN = 60e3;
// What the sweep's selftest plants: a file, and how long before `now` it was last changed (ms). The folders holding them are
// made as old as their oldest file. A build tree is marked by CMakeCache.txt, build.ninja or .ninja_log.
const PLANTED: readonly (readonly [rel: string, age: number])[] = [
  ['out/dev/CMakeCache.txt', 5 * HOUR],                                                           // the main checkout's build: never swept
  ['.claude/worktrees/done/src/a.cpp', 5 * HOUR], ['.claude/worktrees/done/out/dev/CMakeCache.txt', 5 * HOUR],
  ['.claude/worktrees/done/out/scratch/x', 5 * HOUR], ['.claude/worktrees/done/out/captures/run.wav', 5 * HOUR],
  ['.claude/worktrees/done/build-proof/build.ninja', 5 * HOUR],
  ['.claude/worktrees/done/outside/build.ninja', 5 * HOUR],                                       // a folder that only looks like a build name
  ['.claude/worktrees/whole/out/CMakeCache.txt', 5 * HOUR], ['.claude/worktrees/whole/out/scratch/x', 5 * HOUR],   // a tree holding scratch stays
  ['.claude/worktrees/base/out/dev/CMakeCache.txt', 6 * HOUR],                                    // the base worktree (KWB-586)
  ['.claude/worktrees/editing/src/a.cpp', 10 * MIN], ['.claude/worktrees/editing/out/dev/CMakeCache.txt', 5 * HOUR],
  ['.claude/worktrees/building/src/a.cpp', 5 * HOUR], ['.claude/worktrees/building/out/.ninja_log', 10 * MIN],
  ['.claude/worktrees/night/src/a.cpp', 6 * HOUR], ['.claude/worktrees/night/out/dev/CMakeCache.txt', 6 * HOUR],   // named in keepWorktrees
  ['.claude/worktrees/latest/src/a.cpp', 5 * HOUR], ['.claude/worktrees/latest/out/dev/CMakeCache.txt', 5 * HOUR - MIN],   // the newest build, quiet
];

const PLANT_LAYOUT = { folders: {}, concepts: {}, buildOutput: ['out/**', 'build-*/**'], keepWorktrees: ['night'] };

function planted(now: number, guards: Record<string, unknown> = {}): string {
  const root = scratchProject({}, { ...PLANT_LAYOUT, guards });
  const stamp = (rel: string, age: number): void => { const t = (now - age) / 1000; utimesSync(join(root, rel), t, t); };
  for (const [rel, age] of PLANTED) { put(join(root, rel), 'x'); stamp(rel, age); }
  // each folder as old as its file (a file written 10 min ago, the edit or the running build, leaves its folder old: the file says so)
  for (const [rel, age] of PLANTED) {
    const folders = rel.split('/').slice(0, -1);
    for (let n = folders.length; n > 0 && !['.claude', '.claude/worktrees'].includes(folders.slice(0, n).join('/')); n -= 1) stamp(folders.slice(0, n).join('/'), age < HOUR ? 5 * HOUR : age);
  }
  return root;
}

function sweepRows(): VerdictRow[] {
  const now = 1_800_000_000_000;
  const root = planted(now);
  const options = { now, quietMin: 120, measure: (): number => 0 };
  const has = (p: string): number => (existsSync(join(root, p)) ? 1 : 0);
  const dry = sweep(root, { ...options, dryRun: true });
  const dryKept = has('.claude/worktrees/done/out/dev/CMakeCache.txt');
  const gone = sweep(root, options);
  return [
    ['a dry run names the two trees and removes nothing', dry.length === 2 && dryKept ? 1 : 0, 1],
    ['a quiet worktree loses its build tree', has('.claude/worktrees/done/out/dev'), 0],
    ['and the one under a build-* pattern', has('.claude/worktrees/done/build-proof'), 0],
    ['KWB-640: it keeps out/scratch', has('.claude/worktrees/done/out/scratch/x'), 1],
    ['and a folder of the build output that is no build tree', has('.claude/worktrees/done/out/captures/run.wav'), 1],
    ['a build tree that holds scratch stays whole', has('.claude/worktrees/whole/out/scratch/x'), 1],
    ['the base worktree is never touched', has('.claude/worktrees/base/out/dev/CMakeCache.txt'), 1],
    ['but keeps its sources', has('.claude/worktrees/done/src/a.cpp'), 1],
    ['and a folder that only starts like a build name', has('.claude/worktrees/done/outside/build.ninja'), 1],
    ['a worktree whose sources changed 10 min ago keeps its build', has('.claude/worktrees/editing/out/dev/CMakeCache.txt'), 1],
    ['a worktree whose build is running keeps it', has('.claude/worktrees/building/out/.ninja_log'), 1],
    ['the main checkout keeps its build', has('out/dev/CMakeCache.txt'), 1],
    ['a worktree named in keepWorktrees keeps its build', has('.claude/worktrees/night/out/dev/CMakeCache.txt'), 1],
    ['the newest build is kept though quiet', has('.claude/worktrees/latest/out/dev/CMakeCache.txt'), 1],
    ['exactly two folders went', gone.length, 2],
    ['each removal is logged', (readText(join(root, LOG)) ?? '').split('\n').filter(Boolean).length, 2],
  ];
}

// The first run of a project that has not said yes, and the one that has, both through the hook's own `--now`.
function yesRows(hookFile: string): VerdictRow[] {
  const run = (guards: Record<string, unknown>): { left: number; said: string } => {
    const root = planted(Date.now(), guards);
    const r = spawnSync(process.execPath, [hookFile, '--now'], { cwd: root, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: root } });
    return { left: existsSync(join(root, '.claude/worktrees/done/out/dev')) ? 1 : 0, said: r.stdout };
  };
  const first = run({});
  return [
    ['a first run removes nothing', first.left, 1],
    ['and says what it would take', /would remove .*done\/out\/dev/.test(first.said) ? 1 : 0, 1],
    ['once the project says yes it removes', run({ disk: { sweep: true } }).left, 0],
  ];
}

export function selftest(): number {
  const dir = scratchProject();
  const hookFile = fileURLToPath(import.meta.url);
  return verdicts('build-sweep', [
    ...sweepRows(),
    ...yesRows(hookFile),
    ['the hook through the runner refuses nothing (it sweeps in a child of its own)', runHook(hookFile, dir, { hook_event_name: 'SessionStart' }).status, 0],
    ['the report counts what went', sweepReport([{ worktree: 'a', folder: 'out', gb: 1.25 }], false, 50).join('|'),
      'removed .claude/worktrees/a/out (1.3 GB)|build-sweep: 1 build folder(s), 1.3 GB freed; 50 GB free'],
  ]);
}

if (isMain(import.meta.url)) {
  const env = process.env;
  await runAsHook(import.meta.url, 'build-sweep', hook, selftest, {
    flags: {
      '--now': (args) => {
        const root = projectRoot();
        const dry = args.includes('--dry-run') || !saidYes(root);
        for (const line of sweepReport(sweep(root, { now: Date.now(), quietMin: quietMinOf(env), dryRun: dry }), dry, freeGb(root))) console.log(line);
        return 0;
      },
    },
  });
}
