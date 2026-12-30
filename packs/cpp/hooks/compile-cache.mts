// PreToolUse (Bash): every C and C++ build compiles through the shared compiler cache (KWB-112).
// A C++ project in worktrees compiled everything again in each: the Matrix-12's first build in a new worktree was 1,241 to
// 1,554 compile steps (JUCE included) for a change to one file, while ccache sat installed and unused. This refuses a
// build (`cmake --build <dir>`, `ninja -C <dir>`, through the build queue or not) of a folder whose CMakeCache.txt names no
// ccache launcher, when ccache is installed, and names the lines that fix it. A folder not configured yet, a project
// with no C++ and a machine without ccache pass. The rule builds-share-one-compiler-cache says why.
// It also watches the cache (KWB-581), at a session's start and on a build it lets through: nearly full, or entries thrown out
// since the last look, is said once a session with the command that raises it. It never blocks for that (lib/ccache-watch.mts).
// A build of a folder that cannot build (CMakeFiles gone, a compiler or header folder that is stale) is refused with the
// reconfigure (KWB-592, lib/build-tree.mts).
// With it, the project's build output past `guards.disk.warnGb` (KWB-590, lib/disk-watch.mts).
// `--selftest` proves it.
import { spawnSync } from 'node:child_process';
import { chmodSync } from 'node:fs';
import { delimiter } from 'node:path';
import { fileURLToPath } from 'node:url';
import { watchCache } from './lib/ccache-watch.mts';
import { measure, watchDisk } from './lib/disk-watch.mts';
import { cacheFix, ccacheInstalled, foldersBuiltBy, uncachedBuild } from './lib/compile-cache.mts';
import { contextOf, isMain, runAsHook } from './lib/hook-log.mts';
import { missingFlags } from './lib/shared-sources.mts';
import { commandsIn } from './lib/shell-lex.mts';
import { toJson } from './lib/json.mts';
import { treeFault } from './lib/build-tree.mts';
import { plantTrees, treeRows } from './lib/build-tree-selftest.mts';
import { scratchDir } from './lib/files.mts';
import { bashOf, put, scratchProject, snapshot, verdicts, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook, Verdict } from './lib/types.d.mts';
import { pass, refuse, say } from './lib/verdict.mts';

/** A configure that names no shared source for a framework it fetches gives this checkout a copy of its own (KWB-585). */
function unshared(cmd: string, cwd: string, env: Readonly<Record<string, string | undefined>>): string | null {
  const run = commandsIn(cmd, cwd, env['HOME'] ?? '').find((c) => c.words[0] === 'cmake' && c.words.some((w) => w === '-B' || w === '-S'));
  const missing = run ? missingFlags(cmd, run.cwd) : [];
  return missing.length ? `compile-cache: this configure fetches its own copy of ${missing.map((d) => `${d.name} ${d.tag}`).join(', ')}. ` +
    'Every worktree shares one: run it as `node .claude/tools/cmake-shared.mjs configure <the same arguments>`.' : null;
}

/** The compiler cache's state and the build output's size (KWB-590). COMPILE_CACHE_FREE_BYTES names the disk's free space, as a
 *  selftest does; else the disk is asked. */
function watched(name: 'SessionStart' | 'PreToolUse', session: string, env: Readonly<Record<string, string | undefined>>, main: string, cache: boolean): Verdict {
  const said = env['COMPILE_CACHE_FREE_BYTES'];
  const notice = [cache ? watchCache({ env, session, ...(said ? { free: () => Number(said) } : {}) }) : '', watchDisk({ env, session, main })]
    .filter(Boolean).join('\n');
  return notice ? say({ systemMessage: notice, hookSpecificOutput: { hookEventName: name, additionalContext: notice } }) : pass;
}

export const hook: Hook = (event, ctx) => {
  const start = event.hook_event_name === 'SessionStart';
  if (!start && event.tool_name !== 'Bash') return pass;
  const cmd = String(event.tool_input?.command ?? '');
  // The machine's answer, unless the caller's environment names it (COMPILE_CACHE_INSTALLED=yes|no, as a selftest does)
  const said = ctx.env['COMPILE_CACHE_INSTALLED'];
  const installed = (): boolean => (said ? said === 'yes' : ccacheInstalled());
  const session = String(event.session_id ?? '');
  if (start) return watched('SessionStart', session, ctx.env, ctx.projectDir, installed());
  const cwd = event.cwd ?? ctx.projectDir;
  const broken = treeFault(cmd, cwd, ctx.env);
  if (broken) return refuse(`BLOCKED by compile-cache: ${broken}\n`);
  const own = unshared(cmd, cwd, ctx.env);
  if (own) return say({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: own } });
  const bare = uncachedBuild(cmd, cwd, installed);
  if (!bare) return foldersBuiltBy(cmd, cwd).length ? watched('PreToolUse', session, ctx.env, ctx.projectDir, installed()) : pass;
  return refuse(`BLOCKED by compile-cache: ${bare} is configured without the shared compiler cache, so every worktree ` +
    `compiles everything again.\n${cacheFix}\n`);
};

/** A build of a folder is judged by that folder. Whether ccache is installed is the machine's answer, so the case holds only
 *  the rows that are the same either way: a cached folder, a folder not configured yet, and text that only names a build. */
export const worktreeCase: WorktreeCase = {
  files: { '{wt}/cached/CMakeCache.txt': 'CMAKE_CXX_COMPILER:FILEPATH=/usr/bin/c++\nCMAKE_CXX_COMPILER_LAUNCHER:STRING=/opt/homebrew/bin/ccache\n' },
  steps: [
    { label: 'a build of a cached folder in the worktree', event: { tool_name: 'Bash', tool_input: { command: 'cmake --build {wt}/cached --target X' } }, want: 0 },
    { label: 'a folder in the worktree not configured yet', event: { tool_name: 'Bash', tool_input: { command: 'cmake --build {wt}/fresh --target X' } }, want: 0 },
    { label: 'text that names a build', event: { tool_name: 'Bash', tool_input: { command: "echo 'cmake --build {wt}/bare'" } }, want: 0 },
  ],
};

// the compiler is a file every machine has: a cached compiler that is gone is judged (KWB-592)
const C = `CMAKE_CXX_COMPILER:FILEPATH=${process.execPath}\n`;
// The build folders a selftest builds. A launcher set in the CMakeLists is only in the generated rules, never in CMakeCache.txt
// (the Matrix-12, Stellix, Tabula); or only in build.ninja, as a LAUNCHER variable, with rules.ninja beside it naming none (the
// Matrix-12's main checkout).
const FOLDERS: readonly (readonly [string, string])[] = [
  ['bare/CMakeCache.txt', C],
  ['bare/build.ninja', 'build a.o: CXX_COMPILER__x a.cpp\n'],
  ['stopped/CMakeCache.txt', C],   // a configure that stopped before it wrote a build system (KWB-324)
  ['wt/cached/CMakeCache.txt', C],   // a worktree's folder of the same name, uncached (KWB-322)
  ['wt/cached/build.ninja', 'build a.o: CXX_COMPILER__x a.cpp\n'],
  ['cached/CMakeCache.txt', `${C}CMAKE_CXX_COMPILER_LAUNCHER:STRING=/opt/homebrew/bin/ccache\n`],
  ['plain-c/CMakeCache.txt', 'CMAKE_C_COMPILER:FILEPATH=/usr/bin/cc\n'],
  ['set-in-lists/CMakeCache.txt', C],
  ['set-in-lists/CMakeFiles/rules.ninja', 'rule CXX_COMPILER__x\n  command = /opt/homebrew/bin/ccache /usr/bin/c++ $DEFINES -c $in\n'],
  ['in-build/CMakeCache.txt', C],
  ['in-build/CMakeFiles/rules.ninja', 'rule CXX_COMPILER__x\n  command = $LAUNCHER$CODE_CHECK /usr/bin/c++ -c $in\n'],
  ['in-build/build.ninja', 'build a.o: CXX_COMPILER__x a.cpp\n  LAUNCHER = /opt/homebrew/bin/ccache\n'],
  // KWB-380: a build.ninja past 8 MB (a JUCE project's is 9 MB) with the launcher only after the first 8 MB
  ['big/CMakeCache.txt', C],
  ['big/build.ninja', `${'build a.o: CXX_COMPILER__x a.cpp\n'.repeat(300000)}  LAUNCHER = /opt/homebrew/bin/ccache\n`],
];

export function selftest(): number {
  const self = fileURLToPath(import.meta.url);
  const dir = scratchProject();
  for (const [rel, text] of FOLDERS) put(`${dir}/${rel}`, text);
  put(`${dir}/CMakeLists.txt`, 'FetchContent_Declare(JUCE GIT_REPOSITORY https://example.com/j.git GIT_TAG 9.0.5)\n');
  plantTrees(dir);
  const before = snapshot(dir);   // the project as the judge finds it: the rows below must leave it as it is
  const env: Record<string, string | undefined> = { ...contextOf().env, CLAUDE_PACKS_CACHE_DIR: scratchDir('cp-ccache-seen-'), COMPILE_CACHE_FREE_BYTES: '800000000000' };
  // The hook's own process, told by the caller's environment whether ccache is installed (the hook reads that, never the machine, then)
  const run = (cmd: string, have: 'yes' | 'no'): boolean => {
    const r = spawnSync(process.execPath, [self], { cwd: dir, input: toJson(bashOf(cmd, dir)), encoding: 'utf8', env: { ...env, CLAUDE_PROJECT_DIR: dir, COMPILE_CACHE_INSTALLED: have } });
    return r.status === 2;
  };
  // KWB-581: the watch, at a session's start and on a build. A planted `ccache` on PATH answers --print-stats.
  const bin = scratchDir('cp-ccache-bin-');
  const stats = (kib: number, cleanups: number): void => {
    put(`${bin}/ccache`, `#!/bin/sh\nprintf 'cache_size_kibibyte\\t${kib}\\nmax_cache_size_kibibyte\\t9765625\\ncleanups_performed\\t${cleanups}\\n'\n`);
    chmodSync(`${bin}/ccache`, 0o755);
  };
  const told = (event: object, have: 'yes' | 'no' = 'yes'): string => {
    const r = spawnSync(process.execPath, [self], { cwd: dir, input: toJson(event), encoding: 'utf8', env: { ...env, PATH: `${bin}${delimiter}${env['PATH'] ?? ''}`, CLAUDE_PROJECT_DIR: dir, COMPILE_CACHE_INSTALLED: have } });
    return r.stdout ?? '';
  };
  const start = (session: string) => ({ hook_event_name: 'SessionStart', session_id: session, cwd: dir });
  const building = (session: string) => ({ hook_event_name: 'PreToolUse', session_id: session, ...bashOf('cmake --build cached', dir) });
  stats(2_000_000, 0);
  const healthy = told(start('s1'));
  stats(8_984_375, 0);   // 92% of the limit
  const full = told(start('s2'));
  const fullAgain = told(building('s2'));
  const onBuild = told(building('s3'));
  const notABuild = told({ hook_event_name: 'PreToolUse', session_id: 's4', ...bashOf('ls', dir) });
  const none = told(start('s5'), 'no');
  stats(5_000_000, 7);
  const grown = told(start('s6'));
  // KWB-590: a project whose measured build output is past its limit (planted at 0) is told at a session's start
  const big = scratchDir('cp-disk-big-');
  put(`${big}/.claude/layout.json`, toJson({ folders: {}, guards: { disk: { warnGb: 0 } } }));
  put(`${big}/out/dev/CMakeCache.txt`, C);
  measure(big, env);
  const disk = spawnSync(process.execPath, [self], { cwd: big, input: toJson({ ...start('s7'), cwd: big }), encoding: 'utf8', env: { ...env, CLAUDE_PROJECT_DIR: big, COMPILE_CACHE_INSTALLED: 'no' } }).stdout ?? '';
  // KWB-591: one source compiled by 60 targets is named at a session's start, however small the build output is
  const plants = scratchDir('cp-plants-');
  put(`${plants}/.claude/layout.json`, toJson({ folders: {} }));
  put(`${plants}/out/dev/CMakeCache.txt`, C);
  for (let at = 0; at < 60; at += 1) put(`${plants}/out/dev/CMakeFiles/plant_${at}.dir/src/app/Editor.cpp.o`, 'x');
  measure(plants, env);
  const shape = spawnSync(process.execPath, [self], { cwd: plants, input: toJson({ ...start('s8'), cwd: plants }), encoding: 'utf8', env: { ...env, CLAUDE_PROJECT_DIR: plants, COMPILE_CACHE_INSTALLED: 'no' } }).stdout ?? '';
  const said = (cmd: string): boolean => told({ hook_event_name: 'PreToolUse', ...bashOf(cmd, dir) }).includes('its own copy of JUCE 9.0.5');
  const tree = treeRows(dir, (cmd, toolEnv) => {
    const r = spawnSync(process.execPath, [self], { cwd: dir, input: toJson(bashOf(cmd, dir)), encoding: 'utf8', env: { ...env, ...toolEnv, CLAUDE_PROJECT_DIR: dir, COMPILE_CACHE_INSTALLED: 'no' } });
    return { status: r.status, stderr: r.stderr ?? '' };
  });
  return verdicts('compile-cache', [
    ...tree,
    ['KWB-585: a configure with no shared framework source is told', said('cmake -S . -B out'), true],
    ['KWB-585: with the source folder named, nothing is said', said('cmake -S . -B out -DFETCHCONTENT_SOURCE_DIR_JUCE=/x'), false],
    ['KWB-581: a healthy cache says nothing at a session start', healthy, ''],
    ['KWB-581: 92% full is said, with the command', full.includes('(92%)') && full.includes('ccache -M 100G') && full.includes('additionalContext'), true],
    ['KWB-581: and not again on a build of that session', fullAgain, ''],
    ["KWB-581: another session's build says it, and is not blocked", onBuild.includes('(92%)') && onBuild.includes('PreToolUse'), true],
    ['KWB-581: a command that builds nothing says nothing', notABuild, ''],
    ['KWB-581: no ccache on the machine: the watch is silent', none, ''],
    ['KWB-581: cleanups that grew are said', grown.includes('0 -> 7'), true],
    ['KWB-590: build output past its limit is said, with the command, ccache or not', disk.includes('disk-watch') && disk.includes('kit.mjs clean'), true],
    ['KWB-591: one source in 60 targets is named with the rule and the record', shape.includes('Editor.cpp.o in 60') && shape.includes('cpp-a-plant-compiles-only-its-file') && shape.includes('build-speed-and-size.md'), true],
    ['a build of an uncached folder, through the queue', run('node .claude/tools/buildq.mjs cmake --build bare --target X', 'yes'), true],
    ['ninja in an uncached folder', run('node .claude/tools/buildq.mjs ninja -C bare X', 'yes'), true],
    ['a cached folder builds', run('node .claude/tools/buildq.mjs cmake --build cached --target X', 'yes'), false],
    ['a launcher set in the CMakeLists builds', run('node .claude/tools/buildq.mjs cmake --build set-in-lists --target X', 'yes'), false],
    ['a launcher only in build.ninja builds', run('node .claude/tools/buildq.mjs cmake --build in-build --target X', 'yes'), false],
    ['KWB-380: a launcher past 8 MB in build.ninja builds', run('node .claude/tools/buildq.mjs cmake --build big --target X', 'yes'), false],
    ['configuring is not building', run('cmake -B bare -DX=1', 'yes'), false],
    ['a folder not configured yet', run('node .claude/tools/buildq.mjs cmake --build fresh --target X', 'yes'), false],
    ['no C++ in it', run('node .claude/tools/buildq.mjs cmake --build plain-c', 'yes'), false],
    ['text that names a build', run("echo 'cmake --build bare'", 'yes'), false],
    ['KWB-324: a folder whose configure stopped before it wrote a build system', run('node .claude/tools/buildq.mjs cmake --build stopped --target X', 'yes'), false],
    ["KWB-322: after `cd wt;` the build folder is the worktree's, uncached", run('cd wt; git status --short; node .claude/tools/buildq.mjs cmake --build cached --target X', 'yes'), true],
    ['KWB-322: the same after `cd wt &&`', run('cd wt && node .claude/tools/buildq.mjs cmake --build cached --target X', 'yes'), true],
    ['no ccache on the machine', run('node .claude/tools/buildq.mjs cmake --build bare --target X', 'no'), false],
    ['a judge writes no file (the write trap)', writtenSince(dir, before).join(','), ''],
  ]);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'compile-cache', hook, selftest);
