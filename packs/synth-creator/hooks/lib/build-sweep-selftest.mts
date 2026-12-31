// build-sweep's selftest: what a sweep may and may not take, planted, and the first run of a project that has not said yes.
// The hook hands in its own law (importing it here would be a cycle: it imports this file to run its selftest).
import { spawnSync } from 'node:child_process';
import { existsSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { put, readText } from './files.mts';
import { toJson } from './json.mts';
import { runHook, scratchProject, verdicts } from './selftest.mts';
import type { VerdictRow } from './types.d.mts';

/** The law of build-sweep.mts. */
export interface Law {
  sweep: (root: string, options: { now: number; quietMin: number; dryRun?: boolean; measure?: (path: string) => number }) => { worktree: string; folder: string; gb: number }[];
  sweepReport: (gone: readonly { worktree: string; folder: string; gb: number }[], dry: boolean, free: number) => string[];
  log: string;
}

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
  ['.claude/worktrees/taped/src/a.cpp', 5 * HOUR], ['.claude/worktrees/taped/out/runs/CMakeCache.txt', 5 * HOUR],   // holds the recordings
  ['.claude/worktrees/latest/src/a.cpp', 5 * HOUR], ['.claude/worktrees/latest/out/dev/CMakeCache.txt', 5 * HOUR - MIN],   // the newest build, quiet
];

const PLANT_LAYOUT = { folders: {}, concepts: {}, buildOutput: ['out/**', 'build-*/**'], keepWorktrees: ['night'] };

function planted(now: number, guards: Record<string, unknown> = {}): string {
  const root = scratchProject({}, { ...PLANT_LAYOUT, guards });
  // the recordings, wrongly kept in a build tree: named in the layout, they stay (KWB-641)
  put(join(root, '.claude/layout.json'), toJson({ ...PLANT_LAYOUT, guards, recordings: join(root, '.claude/worktrees/taped/out/runs') }));
  const stamp = (rel: string, age: number): void => { const t = (now - age) / 1000; utimesSync(join(root, rel), t, t); };
  for (const [rel, age] of PLANTED) { put(join(root, rel), 'x'); stamp(rel, age); }
  // each folder as old as its file (a file written 10 min ago, the edit or the running build, leaves its folder old: the file says so)
  for (const [rel, age] of PLANTED) {
    const folders = rel.split('/').slice(0, -1);
    for (let n = folders.length; n > 0 && !['.claude', '.claude/worktrees'].includes(folders.slice(0, n).join('/')); n -= 1) stamp(folders.slice(0, n).join('/'), age < HOUR ? 5 * HOUR : age);
  }
  return root;
}

function sweepRows({ sweep, log }: Law): VerdictRow[] {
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
    ['KWB-641: the recordings folder is never taken', has('.claude/worktrees/taped/out/runs/CMakeCache.txt'), 1],
    ['the base worktree is never touched', has('.claude/worktrees/base/out/dev/CMakeCache.txt'), 1],
    ['but keeps its sources', has('.claude/worktrees/done/src/a.cpp'), 1],
    ['and a folder that only starts like a build name', has('.claude/worktrees/done/outside/build.ninja'), 1],
    ['a worktree whose sources changed 10 min ago keeps its build', has('.claude/worktrees/editing/out/dev/CMakeCache.txt'), 1],
    ['a worktree whose build is running keeps it', has('.claude/worktrees/building/out/.ninja_log'), 1],
    ['the main checkout keeps its build', has('out/dev/CMakeCache.txt'), 1],
    ['a worktree named in keepWorktrees keeps its build', has('.claude/worktrees/night/out/dev/CMakeCache.txt'), 1],
    ['the newest build is kept though quiet', has('.claude/worktrees/latest/out/dev/CMakeCache.txt'), 1],
    ['exactly two folders went', gone.length, 2],
    ['each removal is logged', (readText(join(root, log)) ?? '').split('\n').filter(Boolean).length, 2],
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

export function selftest(hookFile: string, { sweep, sweepReport, log }: Law): number {
  const dir = scratchProject();
  return verdicts('build-sweep', [
    ...sweepRows({ sweep, sweepReport, log }),
    ...yesRows(hookFile),
    ['the hook through the runner refuses nothing (it sweeps in a child of its own)', runHook(hookFile, dir, { hook_event_name: 'SessionStart' }).status, 0],
    ['the report counts what went', sweepReport([{ worktree: 'a', folder: 'out', gb: 1.25 }], false, 50).join('|'),
      'removed .claude/worktrees/a/out (1.3 GB)|build-sweep: 1 build folder(s), 1.3 GB freed; 50 GB free'],
  ]);
}
