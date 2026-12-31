#!/usr/bin/env node
// buildq: the machine-wide build queue that build-guard sends every heavy job to (KF-1: the hook named a tool no pack shipped). Its cores come from the
// load governor, across every project on the machine; a job waits for them by itself, and a dead job's are taken back.
// The exit status is the command's own, so `node .claude/tools/buildq.mjs ninja && next` means what it says. A status read after a pipe or an echo is theirs, not the build's (KF-37).
//   node .claude/tools/buildq.mjs <command> [args...]    run it once the governor grants it cores
//   node .claude/tools/buildq.mjs --status               how many of the governor's slots are taken
// W8.8 item 2: the slots are the load governor's (packs/base/hooks/lib/governor.mts), shared with every governed job on the machine;
// BUILDQ_DIR and BUILDQ_SLOTS, the old slot folders, are retired. A job waits in the governor's queue while it says wait.
// KWB-111: every job takes its share of one core budget (BUILDQ_CORES, layout guards.buildq.cores, or a third of the
// machine): its -j or --jobs is cut to it and CMake, CTest and make are told it; it runs at a low priority (BUILDQ_PRIORITY=normal: not).
// KWB-662: compiles and links have their own lane (governor-lanes.mts), apart from test runs and everything else; laneOf says which.
// KWB-406: one build of a build folder at a time (build-folder.mts): a second job on the same folder waits for the first.
// KWB-438: a whole build waits up to two minutes for four cores (build-steps.mts), since it keeps what it starts with; a small one never. It takes
// the whole machine with nobody at it, and 80 % with one project working (governor-room.mts).
// KWB-582: the job count a build is handed is its share of the machine, (cores - 1) / builds running, never over its grant, on the
// command line and in the environment, and said; a long test run waits while the load is high (long-run.mts).
// Typed (typescript order W4): the environment, the folder, the pid and the platform are passed to `main`, never read by it.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { coreBudget, gentle, projectLayout } from '../hooks/lib/core-budget.mts';
import type { Env } from '../hooks/lib/core-budget.mts';
import { budgetOf, free, grantWhenFree, inFlight, machineHost } from '../hooks/lib/governor.mts';
import { buildFolderOf, holdFolder } from '../hooks/lib/build-folder.mts';
import { floorFor, laneOf, shareFor, withJobs } from '../hooks/lib/build-steps.mts';
import { settingsFor } from '../hooks/lib/governor-settings.mts';
import { cpuSecondsOf, holdWhileLoaded, longRun, remember, timed } from '../hooks/lib/long-run.mts';
import { readText } from '../hooks/lib/files.mts';
import { watchedHost } from '../hooks/lib/governor-room.mts';
import { governorDir } from '../hooks/lib/governor-store.mts';
import type { GovernorHost } from '../hooks/lib/governor.mts';
import { BUILD_END, BUILD_START, isMain, logHook } from '../hooks/lib/hook-log.mts';

/** What `--status` prints: the governor's slots in use of its budget (every governed job, builds and the rest). */
export function statusText(host: GovernorHost, project: string): string {
  const used = inFlight(host).jobs.reduce((sum, j) => sum + j.slots, 0);
  return `${used} of ${Math.max(used, budgetOf(host, project).slots)} slots taken`;
}

/** Where the job runs and with what: the caller's environment, folder, pid and platform. */
export interface Where { env: Env; cwd: string; pid: number; platform: string }

/** Runs `asked` once the governor grants it cores (up to the job's own budget), at a low priority; the command's own exit status. */
export function run(asked: readonly string[], { env, cwd, pid, platform }: Where, host: GovernorHost = watchedHost(env, platform)): number {
  const project = env['CLAUDE_PROJECT_DIR'] ?? cwd;
  // W8.8 item 2: the governor owns the slots (BUILDQ_DIR's slot folders are retired); KWB-111's core budget stays the most one build
  // may ask for, and KWB-150 holds: a build alone takes all of it, a build beside others takes what is free (at least 1 core)
  // W8.8 0b: the build runs at its agent's priority (CLAUDE_PACKS_PRIORITY, set from the brief), the governor's default without one
  const priority = env['CLAUDE_PACKS_PRIORITY'] ? Number(env['CLAUDE_PACKS_PRIORITY']) : undefined;
  const folder = buildFolderOf(asked, cwd);
  // KWB-582: held before the folder and the queue, so a long run that waits holds neither a folder nor a share; a compile of a
  // few steps is never held, however long the same command once took (KWB-662)
  const long = longRun(asked, cwd, project, governorDir(host.env, host.home));
  if (long !== null && !(laneOf(asked) === 'build' && folder !== null && floorFor(asked, folder, env) <= 1)) {
    holdWhileLoaded(host, project, long, (line) => console.error(line));
  }
  // KWB-406: one build of a build folder at a time, held before the cores are asked for, so a job waiting on the folder holds none
  const release = folder ? holdFolder(governorDir(host.env, host.home), folder, pid, host.alive, (line) => console.error(line)) : () => {};
  try {
    return runGranted(asked, { env, cwd, pid, platform }, host, { project, priority, atLeast: floorFor(asked, folder, env) });
  } finally {
    release();
  }
}

/** A build ninja has no work for takes no slot and waits for none (KWB-615): one job, straight away. */
function runIdle(asked: readonly string[], env: Env): number {
  const [program = '', ...rest] = withJobs(asked, 1).command;
  console.error('buildq: nothing to build, so it starts at once and takes no cores');
  const r = spawnSync(program, rest, { stdio: 'inherit', env: { ...env, ...settingsFor('build', 1).env } });
  if (r.error) console.error(`buildq: ${program}: ${r.error.message}`);
  return r.status ?? 1;
}

/** The job on its grant, the grant given back after. */
function runGranted(asked: readonly string[], { env, pid, platform }: Where, host: GovernorHost,
  { project, priority, atLeast }: { project: string; priority: number | undefined; atLeast: number }): number {
  if (atLeast === 0) return runIdle(asked, env);
  const layout = projectLayout(project);
  const grow = atLeast > 1 && env.BUILDQ_CORES === undefined && layout.guards?.buildq?.cores === undefined;
  const kind = laneOf(asked);
  const grant = grantWhenFree(host, { kind, upTo: coreBudget(env, layout), ownBudget: true, quick: atLeast === 1, atLeast, grow,
    priority, pid, project, command: asked.join(' ') });
  const started = Date.now();
  // the build's window in the project's hooks.log, so doctor never judges a hook by the time a build took from it
  logHook(project, { event: 'Build', hook: BUILD_START, ms: 0, code: 0, tool: String(pid) });
  const scratch = platform === 'win32' ? null : mkdtempSync(join(tmpdir(), 'buildq-'));
  try {
    // a compile shares the cores with the compiles; a test run with every heavy job (KWB-582), so the load is never doubled
    const builds = inFlight(host).jobs.filter((j) => (j.kind === 'build' || (kind === 'test' && j.kind === 'test')) && j.pausedAt === null).length;
    const share = Math.min(grant.slots, shareFor(host.cores, builds));
    const { command: capped, jobs } = withJobs(asked, share);
    console.error(`buildq: ${jobs} jobs for this run (${host.cores} cores, ${builds} build${builds === 1 ? '' : 's'} running)`);
    const command = gentle(capped, { platform, env });
    const times = scratch === null ? null : join(scratch, 'times');
    const [program = '', ...rest] = times === null ? command : timed(command, times);
    const r = spawnSync(program, rest, { stdio: 'inherit', env: { ...env, ...settingsFor(kind, share).env } });
    if (r.error) console.error(`buildq: ${program}: ${r.error.message}`);
    const used = { seconds: (Date.now() - started) / 1000, cpu: cpuSecondsOf(times === null ? '' : readText(times) ?? '') };
    remember(governorDir(host.env, host.home), project, asked, used, share);
    return r.status ?? 1;
  } finally {
    free(host, grant.id);
    if (scratch !== null) rmSync(scratch, { recursive: true, force: true });
    logHook(project, { event: 'Build', hook: BUILD_END, ms: Date.now() - started, code: 0, tool: String(pid) });
  }
}

/** The tool: `--status`, a usage line (exit 2), or the job. */
export function main(args: readonly string[], where: Where): number {
  if (args[0] === '--status') {
    console.log(statusText(machineHost(where.env), where.env['CLAUDE_PROJECT_DIR'] ?? where.cwd));
    return 0;
  }
  if (!args.length) {
    console.error('usage: node .claude/tools/buildq.mjs <command> [args...] | --status');
    return 2;
  }
  return run(args, where);
}

if (isMain(import.meta.url)) process.exit(main(process.argv.slice(2), { env: process.env, cwd: process.cwd(), pid: process.pid, platform: process.platform }));
