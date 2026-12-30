// A CMake build that shares what every worktree would otherwise make again (KWB-585).
//   node .claude/tools/cmake-shared.mjs configure -S . -B <dir> [cmake's own arguments]
//       each pinned fetched framework comes from one machine-wide folder (fetched once), passed as
//       FETCHCONTENT_SOURCE_DIR_<NAME>; one that cannot be shared is named with why, and CMake fetches it as before
//   node .claude/tools/cmake-shared.mjs measure -- <build command>
//       runs the build and says how many compiles the cache served and how many ran, against the files the branch changed
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { readText } from '../hooks/lib/files.mts';
import { gitRun } from '../hooks/lib/git-run.mts';
import { isMain } from '../hooks/lib/hook-log.mts';
import { declaredSources, fetchShared, flagFor, readStats, report } from '../hooks/lib/shared-sources.mts';
import { trunkOf } from '../hooks/lib/trunk.mts';

const USAGE = 'usage: cmake-shared configure <cmake arguments> | measure -- <build command>';

function configure(args: readonly string[], root: string): number {
  const flags: string[] = [];
  for (const decl of declaredSources(root)) {
    if (decl.why !== null) { console.log(`${decl.name}: not shared (${decl.why}); CMake fetches it into the build folder as before`); continue; }
    try {
      fetchShared(decl, process.env);
      flags.push(flagFor(decl, process.env));
      console.log(`${decl.name} ${decl.tag}: shared source`);
    } catch (err) {
      console.log(`${decl.name}: not shared (${err instanceof Error ? err.message : String(err)}); CMake fetches it as before`);
    }
  }
  return spawnSync('cmake', [...args, ...flags], { cwd: root, stdio: 'inherit' }).status ?? 1;
}

function changedFiles(root: string): number {
  const git = (args: string[]): string => gitRun(args, { cwd: root, env: process.env }).stdout;
  const from = git(['merge-base', `origin/${trunkOf(root, process.env).name}`, 'HEAD']).trim() || 'HEAD';
  return new Set([...git(['diff', '--name-only', from]).split('\n'), ...git(['ls-files', '--others', '--exclude-standard']).split('\n')].filter(Boolean)).size;
}

function measure(command: readonly string[], root: string): number {
  const dir = mkdtempSync(join(tmpdir(), 'cp-measure-'));
  try {
    const log = join(dir, 'ccache-stats.log');
    const r = spawnSync(command[0] ?? '', command.slice(1), { cwd: root, stdio: 'inherit', env: { ...process.env, CCACHE_STATSLOG: log } });
    console.log(report({ ...readStats(readText(log) ?? ''), changed: changedFiles(root) }));
    return r.status ?? 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function main(argv: readonly string[], cwd = process.cwd()): number {
  const [verb, ...rest] = argv;
  const root = resolve(cwd);
  if (verb === 'configure' && rest.length) return configure(rest, root);
  if (verb === 'measure' && rest[0] === '--' && rest.length > 1) return measure(rest.slice(1), root);
  console.error(USAGE);
  return 2;
}

if (isMain(import.meta.url)) process.exit(main(process.argv.slice(2)));
