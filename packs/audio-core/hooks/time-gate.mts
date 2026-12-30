// time-gate (PreToolUse, Bash): nothing lands or is released with a rhythm destination whose sync was not measured (KWB-625). At a
// landing of a branch that changed product code, and at a release (a version tag, `gh release create`, `release-lock.mjs
// --release`): design/time.json is on the ref, and every rhythm row has a passing sync-probe report for its code as it stands,
// its planted dead clock seen red. `--selftest` proves it. A judge on the hook contract: it writes no file.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gitOut, gitRun } from './lib/git-run.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { parseJson, toJson } from './lib/json.mts';
import { matchesAny } from './lib/glob.mts';
import { landingsOf } from './lib/landings.mts';
import { codeKey } from './lib/look-key.mts';
import { checkoutRoot } from './lib/project.mts';
import { put, runHook, scratchProject, verdicts } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import { CASES, REPORTS, reportFault, reportName } from './lib/sync-report.mts';
import type { SyncReport } from './lib/sync-report.mts';
import { judged } from './lib/time-detect.mts';
import { MANIFEST, manifestFaults, rhythm, strings } from './lib/time-manifest.mts';
import type { TimeManifest } from './lib/time-manifest.mts';
import type { Env, Hook, HookContext, HookEvent, VerdictRow } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';

const RELEASE = /(?:^|[;&|\n]\s*)(?:git\s+tag\s+(?:-[asf]\s+)*v\d|gh\s+release\s+create\b|node\s+\S*release-lock\.mjs\s+--release\b)/;

const git = (root: string, env: Env, ...args: string[]): string => gitOut(args, { cwd: root, env }) ?? '';
const show = (root: string, env: Env, ref: string, path: string): string | null => {
  const r = gitRun(['show', `${ref}:${path}`], { cwd: root, env });
  return r.ok ? r.stdout : null;
};

/** Why the rows of `ref` are not proved, one line each. */
export function faultsAt(root: string, env: Env, ref: string): string[] {
  const text = show(root, env, ref, MANIFEST);
  if (text === null) return [`${MANIFEST} is not on ${ref}: every audio project keeps it from its first commit`];
  const manifest = parseJson<TimeManifest>(text);
  const broken = manifestFaults(manifest);
  if (broken.length) return broken;
  const tree = git(root, env, 'ls-tree', '-r', ref);
  const reports = git(root, env, 'ls-tree', '-r', '--name-only', ref).split('\n').filter((n) => matchesAny(n, [REPORTS]));
  return rhythm(manifest).flatMap((row) => {
    const key = codeKey(root, env, { name: 'sync', reference: '', code: strings(row.files) }, ref, tree);
    const mine = reports.find((n) => n === reportName(String(row.probe), key)) ?? reports.filter((n) => n.includes(`/sync-${String(row.probe)}-`)).at(-1);
    const fault = reportFault(mine ? parseJson<SyncReport>(show(root, env, ref, mine) ?? '') : null, key);
    return fault ? [`${String(row.id)}: ${fault}`] : [];
  });
}

function judge(event: HookEvent, ctx: HookContext): ReturnType<Hook> {
  const command = event.tool_input?.command ?? '';
  const why: string[] = [];
  for (const { root, ref } of landingsOf(event, ctx)) {
    const changed = git(root, ctx.env, 'diff', '--name-only', `HEAD...${ref}`).split('\n').filter(Boolean);
    if (changed.some((f) => judged(f) || f === MANIFEST)) why.push(...faultsAt(root, ctx.env, ref).map((f) => `  ${ref}: ${f}`));
  }
  if (RELEASE.test(command)) why.push(...faultsAt(checkoutRoot(ctx.projectDir, join(ctx.cwd, 'x'), ctx.cwd), ctx.env, 'HEAD').map((f) => `  release: ${f}`));
  if (!why.length) return pass;
  return refuse(`BLOCKED by time-gate: sync is not proved for the code as it stands:\n${[...new Set(why)].join('\n')}\n`
    + 'Measure it (`node .claude/tools/sync-probe.mjs --all`, the audio at 90, 120 and 140 BPM, a tempo change, a transport jump, internal, MIDI clock), commit the reports, then land.');
}

export const hook: Hook = (event, ctx) => (event.tool_name === 'Bash' && event.hook_event_name !== 'PostToolUse' ? judge(event, ctx) : pass);

export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a command that is no landing passes in the worktree', event: { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git status' }, cwd: '{wt}' }, want: 0 },
    { label: 'a merge from a worktree on a branch that is no trunk judges nothing', event: { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git merge work/x' }, cwd: '{wt}' }, want: 0 },
  ],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const row = { id: 'delay.time', kind: 'rhythm', sync: ['host', 'internal', 'midi'], divisions: ['1/8'], default: 'synced', probe: 'delay', files: ['src/delay.cpp'] };
  const dir = scratchProject({ 'src/delay.cpp': 'x\n' });
  const run = (...args: string[]): string => gitRun(args, { cwd: dir, env: process.env }).stdout.trim();
  const commit = (): void => { run('add', '-A'); run('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'x'); };
  run('init', '-q', '-b', 'main');
  commit();
  const release = (): number => runHook(hookFile, dir, { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'gh release create v1' } }).status ?? -1;
  const bare = release();
  put(join(dir, MANIFEST), toJson({ destinations: [row] }));
  commit();
  const unmeasured = release();
  const key = codeKey(dir, process.env, { name: 'sync', reference: '', code: row.files }, 'HEAD');
  const cases = Object.fromEntries(CASES.map((c) => [c.name, 'pass']));
  put(join(dir, reportName('delay', key)), toJson({ probe: 'delay', code: key, verdict: 'pass', plantRed: false, cases }));
  commit();
  const unplanted = release();
  put(join(dir, reportName('delay', key)), toJson({ probe: 'delay', code: key, verdict: 'pass', plantRed: true, cases }));
  commit();
  const proved = release();
  put(join(dir, 'src/delay.cpp'), 'y\n');
  commit();
  const stale = release();
  const rows: VerdictRow[] = [
    ['a release with no manifest', bare, 2],
    ['a rhythm row never measured', unmeasured, 2],
    ['a report whose plant was not seen', unplanted, 2],
    ['a fresh passing report', proved, 0],
    ['the code moved after the report', stale, 2],
  ];
  return verdicts('time-gate', rows);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'time-gate', hook, selftest);
