// time-guard: nothing is slow without someone being told (after a night of two-hour panel exports that
// every agent, and the session watching them, took for normal).
//
// PreToolUse + PostToolUse on every tool, for the session and every agent it starts. After a call it tells the caller
// (exit 2 on PostToolUse: the call has run, nothing is blocked, the words reach the agent) when:
//   1. THE CALL ITSELF TOOK LONG: more than SLOW_CALL_MIN minutes (a question to the user never counts): it owes a logged fast
//      form, and a measurement run again over unchanged inputs a cache (KWB-644, KWB-645: fast-form-owed asks at the turn's end);
//   2. SOMETHING ON THE MACHINE IS SLOW (looked at once a minute at most): a panel export older than EXPORT_MIN, more than
//      CHROME_MAX headless Chromes or one older than CHROME_MIN, whoever started them; and, among the processes this session
//      started (lib/own-processes.mts, KWB-87: unattended sessions were told to kill the runners that started them), a build
//      older than BUILD_MIN, a ctest run older than CTEST_MIN, a probe older than PROBE_MIN (guards.time.probePattern says
//      what a probe is), a wait loop older than WAIT_LOOP_MIN. Another session's processes are its own guard's to judge;
//   3. AN AGENT'S WORKTREE HAS NOT MOVED: work unsaved for SAVE_MIN, no commit for QUIET_MIN, or two agents in one;
//   4. THE CONTROLLER (the session in the main checkout, never one working inside a worktree: KWB-87) sees every worktree
//      holding work unsaved for long, every SCAN_MIN minutes;
//   5. THE DISK IS FILLING: free space under the floor, with the largest out/ and build/ folders (lib/time-disk.mts, KWB-551);
// and before a call it REFUSES a wait that can never end: `until ! pgrep -f "<words>"`, whose pgrep finds the loop's own
// command line (a heredoc body is text, not a loop). A finding is said again only after REPEAT_MIN minutes.
// Project values: .claude/layout.json "guards": { "time": { "probePattern", "saveCommand" }, "disk": { "floorGb" } }.
//   node time-guard.mjs --selftest   (lib/time-guard-selftest.mts)
// On the hook contract (typescript order W4): the project, the environment, the session's pid and the time come from the event's
// context. A judge: what it remembers is kept in the caller's temp folder, never in the project, and its scan of every worktree
// runs detached as before (lib/time-state.mts; findings in lib/time-findings.mts).
import { fileURLToPath } from 'node:url';
import { matchesAny } from './lib/glob.mts';
import { contextOf, isMain, runAsHook } from './lib/hook-log.mts';
import type { GitGuards } from './lib/remote-heads.mts';
import { cutHeredocs } from './lib/shell-lex.mts';
import { isRecord, parseJson } from './lib/json.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import { asks, idOf, inputsOf, measures, noteRun } from './lib/slow-calls.mts';
import { declareShared, worktreeStep } from './lib/time-claims.mts';
import { diskFindings, scanDisk } from './lib/time-disk.mts';
import { DEFAULTS, LIMITS, machineFindings } from './lib/time-findings.mts';
import type { Row, TimeCfg } from './lib/time-findings.mts';
import { lookLater, readLook, takeLook } from './lib/time-look.mts';
import type { LookAsk } from './lib/time-look.mts';
import { lateNews, lateOf, loadState, placeOf, readLate, saveState, scanLater, scanNow, stillLate } from './lib/time-state.mts';
import type { GuardState, Late, Place } from './lib/time-state.mts';
import type { Hook, HookEvent } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';

export { DEFAULTS };

// A call that lasts as long as someone else's work: a question to the user, and a foreground agent (KWB-318: a 12-minute agent was "slow")
const WAITS_BY_DESIGN: ReadonlySet<string> = new Set(['AskUserQuestion', 'Agent', 'Task']);

/** What one call to `run` needs. The hook gives the first group from its context; a selftest gives the second (a made-up process table, its own state). */
export interface RunOptions {
  place: Place;
  cfg: TimeCfg;
  /** The hook's own file, started with `--scan-worktrees` for the controller's scan. */
  self: string;
  /** The Claude Code process the event came from. */
  sessionPid: number;
  /** Seconds since the epoch. */
  now: number;
  rows?: readonly Row[] | null;
  own?: ReadonlySet<number> | null;
  commitMin?: number | null | ((wt: string) => number | null);
  state?: GuardState | null;
  worktrees?: Readonly<Record<string, number | null>> | null;
  late?: Late | null;
  /** The volume's free bytes, a selftest's own figure; a real call asks the volume. */
  free?: number;
}

/** Says a finding once: null while it was said less than REPEAT_MIN ago. */
function sayOnce(key: string, msg: string, now: number, st: GuardState): string | null {
  const told = (st.told ??= {});
  if (now - (told[key] ?? 0) < LIMITS.repeat * 60) return null;
  told[key] = now;
  return msg;
}

/** What the guard says about one event; remembers in `state` (a selftest's own) or in the caller's temp folder. */
export function run(event: HookEvent, opts: RunOptions): string[] {
  const { place, cfg, now } = opts;
  const rows = opts.rows ?? null;
  const st = opts.state ?? loadState(place);
  const keep = (): void => { if (!opts.state) saveState(place, st); };
  const said: string[] = [];
  const tid = typeof event['tool_use_id'] === 'string' ? event['tool_use_id'] : '';
  const input = event.tool_input ?? {};
  declareShared(event, st, now, place);
  if (event.hook_event_name === 'PreToolUse') {
    const cmd = (event.tool_name === 'Bash' ? cutHeredocs(String(input.command ?? '')).text : '');   // a heredoc body is text, not a loop
    if (/until\s+!\s*pgrep\s+-[a-z]*f\s+(['"])(?!\[)/.test(cmd)) {
      return ['REFUSED: `until ! pgrep -f "..."` never ends: pgrep -f finds the loop\'s own command line, which holds the same words. Run the work ' +
        "with run_in_background and wait for its notification; or, if you must poll, make the pattern unable to match itself: pgrep -f '[T]abulaFaceProbe --x'"];
    }
    if (tid) (st.starts ??= {})[tid] = now;
    const ran = String(input.command ?? '');   // a measurement's inputs are read before it runs: it may write what it read
    if (tid && event.tool_name === 'Bash' && measures(ran)) (st.inputs ??= {})[tid] = inputsOf(String(event.cwd ?? place.projectRoot), place.env, ran);
    keep();
    return [];
  }
  // 1. the call itself
  const started = tid ? st.starts?.[tid] : undefined;
  if (tid && st.starts) delete st.starts[tid];
  const inputs = st.inputs?.[tid] ?? '';
  if (tid && st.inputs) delete st.inputs[tid];
  if (started !== undefined && !WAITS_BY_DESIGN.has(event.tool_name ?? '')) {
    const command = String(input.command ?? event.tool_name ?? '');
    // kept for the turn's end (lib/slow-calls.mts); a governed command is kept by `governed` itself
    const row = rows === null && !/\b(?:governed|buildq)\.m?js\b/.test(command)
      ? noteRun(String(event.cwd ?? place.projectRoot), { command, seconds: now - started, inputs, at: now * 1000 }) : null;
    if ((now - started) / 60 > LIMITS.slowCall) {
      said.push(`this call took ${((now - started) / 60).toFixed(0)} min (more than ${LIMITS.slowCall}): \`${command.slice(0, 80)}\`. It owes a logged fast form: name ${row?.id ?? idOf(command)} in a bug entry, and never wait on it as normal`);
    } else if (row?.why === 'repeat') said.push(`${asks(row)}: name ${row.id} in a bug entry`);
  }
  // 2. the machine, once a minute at most: looked at in a process of its own (W8.3: `ps` and a git call per worktree are 40 to 500 ms),
  //    the finding said by the event after it. A selftest hands its own table and looks at once.
  const look = rows === null ? readLook(place) : null;
  const ask: LookAsk = { cfg, sessionPid: opts.sessionPid, worktrees: [] };
  let lookDue = false;
  const tellFindings = (found: readonly (readonly [string, string])[]): void => { for (const [key, msg] of found) { const m = sayOnce(key, msg, now, st); if (m) said.push(m); } };
  if (rows !== null) { st.looked = now; tellFindings(machineFindings(rows, opts.own ?? null, cfg)); }
  else {
    if (now - (st.looked ?? 0) >= LIMITS.lookEveryS) { st.looked = now; lookDue = true; }
    if (look && look.at > (st.lookTold ?? 0)) { st.lookTold = look.at; tellFindings(look.findings); }
  }
  // 3. each agent's own worktree: where its calls work, its claim, its clocks (lib/time-claims.mts; its git at most once a minute, KWB-24)
  const who = event.agent_id ?? 'main';
  const three = worktreeStep(event, { st, place, cfg, now, commitMin: opts.commitMin ?? null, look, real: rows === null, sayOnce: (k, m) => sayOnce(k, m, now, st) });
  said.push(...three.said);
  if (three.ask) { ask.worktrees.push(three.ask); if (three.since !== undefined) (ask.since ??= {})[three.ask] = three.since; lookDue = true; }
  // 4. the controller sees every worktree: a git status in each runs in its own process, never in the hook (KWB-24: a synth's
  // 125 worktrees took over a minute, the hook was killed at its timeout before it saved `scanned`, so every call scanned again)
  const controller = who === 'main' && !place.inWorktree; // a session working inside a worktree is not the controller (KWB-87)
  const scan = opts.worktrees ?? (rows !== null ? {} : null);
  // a worktree the project tells its lead to leave alone (guards.time.ignoreWorktrees, globs of names) is never told of (KWB-365)
  const told = (entry: string): boolean => !matchesAny(entry.split(' ')[0] ?? '', cfg.ignoreWorktrees ?? []);
  const tell = (all: readonly string[], old = false): void => {
    const news = lateNews(all, st, now).filter(told);   // one worktree is said when new, not at every scan while it stays as it was (KWB-451)
    const list = old ? stillLate(place, news, st, now, cfg.git) : news;
    if (list.length) said.push(`worktrees holding work unsaved for more than ${LIMITS.save} min: ${list.join(', ')}. Ask their agents to save (${cfg.saveCommand}), or find why they stall`);
  };
  if (controller && (now - (st.scanned ?? 0) >= LIMITS.scan * 60 || scan !== null)) {
    st.scanned = now;
    if (scan) tell(lateOf(scan));
    else { saveState(place, st); scanLater(place, opts.self); }
  }
  const found = opts.late ?? (rows === null ? readLate(place) : null);
  if (controller && found && found.at > (st.lateTold ?? 0)) { st.lateTold = found.at; tell(found.list, true); }
  // 5. the disk; a selftest's made-up machine has one only when it says how full
  if (rows === null || opts.free !== undefined) said.push(...diskFindings(place, st, { floorGb: cfg.diskFloorGb, now, self: opts.self, free: opts.free }));
  st.starts = Object.fromEntries(Object.entries(st.starts ?? {}).filter(([, v]) => now - v < 86400));
  keep();
  if (lookDue) lookLater(place, opts.self, ask);
  return said;
}

/** guards.time from the layout (the two strings it may set and its switches), and guards.git, which says how a branch is judged against its remote. */
function timeCfg(guards: Readonly<Record<string, unknown>> | undefined): Partial<TimeCfg> {
  const git = guards?.['git'];
  const disk = guards?.['disk'];
  const floor = isRecord(disk) ? disk['floorGb'] : undefined;
  const remote = { ...(isRecord(git) ? { git: git as GitGuards } : {}), ...(typeof floor === 'number' ? { diskFloorGb: floor } : {}) };
  const time = guards?.['time'];
  if (time === null || typeof time !== 'object') return remote;
  const { probePattern, saveCommand, agentsCommit, ignoreWorktrees } = time as Record<string, unknown>;
  const ignored = Array.isArray(ignoreWorktrees) ? ignoreWorktrees.filter((g): g is string => typeof g === 'string') : [];
  return {
    ...remote,
    ...(typeof probePattern === 'string' ? { probePattern } : {}), ...(typeof saveCommand === 'string' ? { saveCommand } : {}),
    ...(typeof agentsCommit === 'boolean' ? { agentsCommit } : {}), ...(ignored.length ? { ignoreWorktrees: ignored } : {}),
  };
}

export const hook: Hook = (event, ctx) => {
  let said: string[];
  try {
    said = run(event, { place: placeOf(ctx.projectDir, ctx.env), cfg: { ...DEFAULTS, ...timeCfg(ctx.layout.guards) }, self: fileURLToPath(import.meta.url), sessionPid: ctx.sessionPid, now: ctx.now / 1000 });
  } catch { return pass; } // the guard never stops work by failing itself
  return said.length ? refuse(`time-guard: ${said.join('\n time-guard: ')}`) : pass;
};

const loop = (pattern: string): string => ['until', '!', 'pgrep', '-f', pattern, '>/dev/null;', 'do', 'sleep', '5;', 'done'].join(' ');

/** The endless wait loop is refused in a worktree, and one that cannot match itself passes. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'an endless wait loop after a cd into the worktree', event: { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: `cd {wt} && ${loop('"cmake --build"')}` } }, want: 2 },
    { label: 'a pgrep that cannot match itself', event: { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: `cd {wt} && ${loop("'[c]make --build'")}` } }, want: 0 },
  ],
};

export async function selftest(): Promise<number> {
  return (await import('./lib/time-guard-selftest.mts')).selftest(fileURLToPath(import.meta.url), run);
}

if (isMain(import.meta.url)) {
  await runAsHook(import.meta.url, 'time-guard', hook, selftest, {
    flags: {
      '--scan-worktrees': () => { const ctx = contextOf(); return scanNow(placeOf(ctx.projectDir, ctx.env), Date.now() / 1000, timeCfg(ctx.layout.guards).git); },
      '--scan-disk': () => scanDisk(placeOf(contextOf().projectDir, contextOf().env), Date.now() / 1000),
      '--look': (args) => {
        const ask = parseJson<LookAsk>(args[args.indexOf('--look') + 1]);
        const ctx = contextOf();
        return ask ? takeLook(placeOf(ctx.projectDir, ctx.env), ask, Date.now() / 1000) : 1;
      },
    },
  });
}
