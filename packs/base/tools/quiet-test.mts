#!/usr/bin/env node
// Runs a test command so it never reaches the user's desktop: no window, no browser, no stolen focus. Every test, gate and
// check goes through it, so the settings are made once. A run's exit code is the command's own.
//   node .claude/tools/quiet-test.mjs <command> [args...]
// On Linux a window opens on a virtual display. macOS has none, so the user's app is put back whenever something this run
// started comes to the front, and a project's rig reads QUIET_TEST to stay out of the Dock (the test-quietly skill).
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { isMain } from '../hooks/lib/hook-log.mts';
import { budgetEnv, capJobs, coreBudget, projectLayout, shareOf } from '../hooks/lib/core-budget.mts';
import type { Env } from '../hooks/lib/core-budget.mts';
import { closeSync, existsSync, mkdirSync, openSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { governorDir } from '../hooks/lib/governor-store.mts';

const REFUSED = 2;
const SLOTS = Number(process.env.BUILDQ_SLOTS ?? 2);  // the build queue's slots: a test run takes one slot's share

/** What every run is told, for each tool that reads its own switch. */
export const QUIET_ENV = { CI: '1', HEADLESS: '1', QUIET_TEST: '1', BROWSER: 'none', ELECTRON_ENABLE_LOGGING: '0' };

/** How to run a command: the wrapped command and its environment (with `guard` set where the focus is watched), or why it may not. */
export interface Plan { command?: string[]; env?: Env; guard?: boolean; refused?: string; said?: string }

const has = (tool: string, env: Env): boolean => spawnSync('sh', ['-c', `command -v ${tool}`], { env, stdio: 'ignore' }).status === 0;
const low = (command: readonly string[], env: Env): string[] => (has('nice', env) ? ['nice', '-n', '10', ...command] : [...command]);

type Wrapper = (command: readonly string[], env: Env) => Plan;

/** The machine's one screen lock: a file in the load governor's folder, shared by every project and worktree (KWB-407). */
export const screenLock = (env: Env): string => join(governorDir(env, env.HOME || homedir()), 'screen.lock');

/** Makes the lock file a rig opens to flock, so a rig never has to create it. */
function makeLockFile(file: string): void {
  mkdirSync(dirname(file), { recursive: true });
  closeSync(openSync(file, 'a'));
}

const WRAPPERS: Readonly<Record<string, Wrapper>> = {
  linux(command, env) {
    if (!env.DISPLAY && !env.WAYLAND_DISPLAY) return { command: low(command, env), env };
    if (!has('xvfb-run', env)) return { refused: 'quiet-test: xvfb-run is not installed, so a window would open on the desktop. Install xvfb.' };
    const { WAYLAND_DISPLAY: _dropped, ...rest } = env;
    return { command: low(['xvfb-run', '-a', ...command], env), env: rest };
  },
  darwin(command, env) {
    // KWB-407: the Mac has one screen for every run on the machine, so two gates' windows cover each other; a rig holds an
    // exclusive flock on this file while its window is open (the test-quietly skill), and a second rig waits for it
    return { command: low(command, env), env: { ...env, QUIET_TEST_SCREEN_LOCK: screenLock(env) }, guard: true };
  },
};

/** How to run a command here: the wrapped command and its environment, or why it may not run. KWB-111: the run takes a
    build slot's share of the machine's core budget (its --jobs or -j cut to it, and CTest told it), beside the build queue. */
export function plan(command: readonly string[], env: Env = process.env, platform: string = process.platform, cwd: string = process.cwd()): Plan {
  const most = shareOf(coreBudget(env, projectLayout(env.CLAUDE_PROJECT_DIR ?? cwd)), SLOTS);
  const quiet = budgetEnv({ ...env, ...QUIET_ENV }, most);
  const capped = capJobs(command, most);
  const planned = (WRAPPERS[platform] ?? ((c, e) => ({ command: low(c, e), env: e })))(capped, quiet);
  const said = cutSaid(command, capped, most);
  return said ? { ...planned, said } : planned;
}

/** What a cut job count is told as (KWB-325: `-j 8` ran as `-j 3` and nothing said so), or null when none was cut. */
function cutSaid(asked: readonly string[], ran: readonly string[], most: number): string | null {
  const cut = asked.flatMap((word, i) => (word === ran[i] ? [] : [`${word} as ${ran[i] ?? ''}`]));
  if (!cut.length) return null;
  return `quiet-test: the job count ${cut.join(', ')}: ${most} is this run's share of the machine's core budget ` +
    '(BUILDQ_CORES, or guards.buildq.cores in .claude/layout.json, sets the budget)';
}

// KWB-583: one look a second, and one lsappinfo call a look while the user's app stays in front
const LOOK_EVERY_MS = 1000;

/** The tool's full path, looked up once. KWB-583: spawned by name, node tries a posix_spawn in every PATH entry before the
    right one, and a long PATH made one look cost 165 ms of CPU. */
const toolAt = (name: string, env: Env): string =>
  (env.PATH ?? '').split(delimiter).map((dir) => join(dir, name)).find((file) => existsSync(file)) ?? name;

interface FrontApp { asn: string; pid: number; name: string | undefined }

/** Watches which app is in front and sends the user's back over one this run started; their own switch of app is left alone.
    The user's app is read now; the function returned starts the watch once the run has its pid. */
function focusGuard(env: Env): (childPid: number) => NodeJS.Timeout {
  const [lsappinfo, ps, open] = [toolAt('lsappinfo', env), toolAt('ps', env), toolAt('open', env)];
  const ask = (tool: string, args: readonly string[]): string =>
    execFileSync(tool, args, { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  // macOS 27 words it `"Name" ASN:... pid = N`; older ones `"pid"=N` and `"LSDisplayName"="Name"` (KWB-583)
  const appAt = (asn: string): FrontApp => {
    const info = ask(lsappinfo, ['info', '-only', 'pid', '-only', 'name', asn]);
    const name = /"LSDisplayName"="([^"]+)"/.exec(info) ?? /^"([^"]+)" ASN:/.exec(info);
    return { asn, pid: Number(/(?:"pid"=|\bpid = )(\d+)/.exec(info)?.[1]), name: name?.[1] };
  };
  const startedBy = (root: number, pid: number): boolean => {
    for (let at = pid; at > 1; at = Number(ask(ps, ['-o', 'ppid=', '-p', String(at)])))
      if (at === root) return true;
    return false;
  };
  let mine: FrontApp = { asn: '', pid: 0, name: undefined };
  try { mine = appAt(ask(lsappinfo, ['front'])); } catch { /* nothing read yet: the first look takes the app then in front */ }
  return (childPid) => setInterval(() => {
    try {
      const asn = ask(lsappinfo, ['front']);
      if (asn === mine.asn) return;
      const now = appAt(asn);
      if (startedBy(childPid, now.pid)) spawnSync(open, ['-a', mine.name ?? ''], { env });
      else mine = now;
    } catch { /* an app that closed between two looks has nothing to send back */ }
  }, LOOK_EVERY_MS);
}

/** Runs the command quietly; resolves with its exit code (REFUSED when it may not run or could not start). */
export function main(command: readonly string[], env: Env = process.env, platform: string = process.platform): Promise<number> {
  if (command.length === 0) {
    console.error('usage: node .claude/tools/quiet-test.mjs <command> [args...]');
    return Promise.resolve(REFUSED);
  }
  const run = plan(command, env, platform);
  if (run.refused || !run.command || !run.env) {
    console.error(run.refused);
    return Promise.resolve(REFUSED);
  }
  if (run.said) console.error(run.said);
  if (run.env.QUIET_TEST_SCREEN_LOCK) makeLockFile(run.env.QUIET_TEST_SCREEN_LOCK);
  const [program = '', ...rest] = run.command;
  // the user's app is read before the command starts, so a window it opens at once is never taken for theirs (KWB-583)
  const watch = run.guard ? focusGuard(run.env) : undefined;
  const child = spawn(program, rest, { env: run.env, stdio: 'inherit' });
  const guard = child.pid !== undefined ? watch?.(child.pid) : undefined;
  return new Promise((resolve) => {
    child.on('error', (error) => {
      console.error(`quiet-test: ${error.message}`);
      resolve(REFUSED);
    });
    child.on('exit', (code, signal) => {
      clearInterval(guard);
      resolve(code ?? (signal ? 1 : 0));
    });
  });
}

if (isMain(import.meta.url)) process.exit(await main(process.argv.slice(2)));
