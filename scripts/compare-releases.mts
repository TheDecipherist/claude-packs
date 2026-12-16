// How long Claude waits for the hooks under a published release and under this tree: the two installed from scratch into the same made-up
// project (replay-lib's: 700 sources, a remote, seven worktrees), the same events played into both through the command each install's
// own settings.json holds, wall to wall. The two take turns event by event, so whatever else the machine does slows both alike.
//   node scripts/compare-releases.mts --release 1.8.2 [--config node] [--rounds 40] [--out build/evidence/compare/1.8.2-node.json]
// `--jobs synth` plays whole jobs instead (scripts/synth-jobs.mts): a DSP module, a panel page, each the sum of its calls' hooks.
// The release comes from npm. Each side's first rounds (WARM) are played and left out: they start the resident runner.
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { loadavg } from 'node:os';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { put, scratchDir } from '../packs/base/hooks/lib/files.mts';
import { readJson, toJson } from '../packs/base/hooks/lib/json.mts';
import { SYNTH_JOBS, doCall, inputOf, setStage, type Job } from './synth-jobs.mts';
import { CLI, KIT, git, makeScratch, payloadOf, settingsCommandOf, sh, type Fixture } from './replay-lib.mts';

const arg = (name: string, fallback: string): string => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1] ?? fallback; };
const WARM = 3;
const LAG_MS = 100;   // how long the remote takes to answer, for both
const call = (tool: string): Fixture[] => [{ event: 'PreToolUse', tool }, { event: 'PostToolUse', tool }];
/** What Claude waits for, whole: a tool call is the hooks before it and the hooks after it (a release may have none after). */
const EVENTS: readonly { name: string; steps: readonly Fixture[] }[] = [
  { name: 'a Bash call', steps: call('Bash') },
  { name: 'a Write', steps: call('Write') },
  { name: 'an Edit', steps: call('Edit') },
  { name: 'a Read', steps: call('Read') },
  { name: 'a prompt', steps: [{ event: 'UserPromptSubmit', tool: '' }] },
  { name: 'the end of a turn', steps: [{ event: 'Stop', tool: '' }] },
];

interface Side { name: string; dir: string; cli: string; env: NodeJS.ProcessEnv; command: (event: string, tool: string) => string | null; ms: Map<string, number[]>; exits: Map<string, number> }

function side(name: string, cli: string, root: string, config: string): Side {
  const at = join(root, name);
  mkdirSync(at, { recursive: true });
  const env: NodeJS.ProcessEnv = { ...process.env, CLAUDE_PACKS_CACHE: join(at, 'cache'), CLAUDE_PACKS_LSP: 'off' };
  delete env['CLAUDE_PID'];
  const { dir, shim } = makeScratch(at, LAG_MS, env, config, cli);
  return { name, dir, cli, env: { ...env, CLAUDE_PROJECT_DIR: dir, GIT_EXEC_PATH: shim }, command: settingsCommandOf(dir), ms: new Map(), exits: new Map() };
}

/** One step's hooks, wall to wall; 0 where this install runs none for it. */
function wait(s: Side, name: string, step: Fixture, input: string): number {
  const command = s.command(step.event, step.tool);
  if (command === null) return 0;
  const began = performance.now();
  const r = spawnSync('sh', ['-c', command], { cwd: s.dir, env: s.env, input, encoding: 'utf8', timeout: 120_000 });
  const took = performance.now() - began;
  const exit = `${name}, ${step.event}: exit ${r.status}`;
  if (r.status !== 0 && !s.exits.has(exit)) console.log(`${s.name}: ${exit}\n${r.stderr.slice(0, 600)}`);
  s.exits.set(exit, (s.exits.get(exit) ?? 0) + 1);
  return took;
}

function play(s: Side, e: (typeof EVENTS)[number], k: number, keep: boolean): void {
  const took = e.steps.reduce((sum, step) => sum + wait(s, e.name, step, payloadOf(s.dir, step, k)), 0);
  if (keep) s.ms.set(e.name, [...(s.ms.get(e.name) ?? []), took]);
}

/** A whole job: the prompt, each call's hooks with the call done between them, and the end of the turn. */
function playJob(s: Side, job: Job & { starts: readonly string[] }, k: number, keep: boolean): void {
  const head = { session_id: `job-${k}`, cwd: s.dir };
  const at = (event: string, tool: string, more: object): number => wait(s, job.name, { event, tool }, toJson({ ...head, hook_event_name: event, ...more }));
  setStage(s.dir, job.starts);
  let took = at('UserPromptSubmit', '', { prompt: job.prompt });
  for (const call of job.calls) {
    const what = { tool_name: call.tool, tool_input: inputOf(s.dir, call) };
    took += at('PreToolUse', call.tool, what);
    doCall(s.dir, call);
    took += at('PostToolUse', call.tool, { ...what, tool_response: { success: true } });
  }
  took += at('Stop', '', { stop_hook_active: false });
  setStage(s.dir, []);
  if (keep) s.ms.set(job.name, [...(s.ms.get(job.name) ?? []), took]);
}

/** The kit's own commands, each side's own, on its installed project: what a person waits for at a terminal. */
const COMMANDS = ['doctor', 'update'] as const;
function command(s: Side, name: (typeof COMMANDS)[number], keep: boolean): void {
  const began = performance.now();
  const r = spawnSync('node', [s.cli, name, '--dir', s.dir], { cwd: s.dir, env: s.env, encoding: 'utf8', timeout: 600_000 });
  const took = performance.now() - began;
  const exit = `${name}: exit ${r.status}`;
  s.exits.set(exit, (s.exits.get(exit) ?? 0) + 1);
  if (keep) s.ms.set(name, [...(s.ms.get(name) ?? []), took]);
}

const quantile = (values: readonly number[], q: number): number => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * q))] ?? Number.NaN;
const round = (n: number): number => Math.round(n * 10) / 10;

function main(): void {
  const release = arg('release', '1.8.2');
  const config = arg('config', 'node');
  const rounds = Number(arg('rounds', '40'));
  const jobs = arg('jobs', '') === 'synth';
  const root = scratchDir('compare-releases-');
  const got = sh(`npm install --prefix ${join(root, 'release')} --no-audit --no-fund @thedecipherist/claude-packs@${release}`, root);
  if (got.status !== 0) throw new Error(got.out);
  const old = side('old', join(root, 'release/node_modules/@thedecipherist/claude-packs/bin/claude-packs.mjs'), root, config);
  const now = side('now', CLI, root, config);
  if (jobs) for (const s of [old, now]) git(s.dir, 'push', '-q', 'origin', '--all');   // a job ends with its work pushed, so no end of turn is refused
  const loads: number[] = [];
  for (let k = 0; k < rounds + WARM; k += 1) {
    loads.push(loadavg()[0] ?? 0);
    const pair = k % 2 ? [old, now] : [now, old];
    if (jobs) for (const job of SYNTH_JOBS) for (const s of pair) playJob(s, job, k, k >= WARM);
    else for (const e of EVENTS) for (const s of pair) play(s, e, k, k >= WARM);
  }
  const turns = Math.min(8, rounds);   // the first of each is cold and left out
  if (!jobs) for (const name of COMMANDS) for (let k = 0; k <= turns; k += 1) for (const s of k % 2 ? [old, now] : [now, old]) command(s, name, k > 0);
  sh(`node ${CLI} daemon stop --dir ${now.dir}`, now.dir, now.env);
  const names: readonly string[] = jobs ? SYNTH_JOBS.map((j) => j.name) : [...EVENTS.map((e) => e.name), ...COMMANDS];
  const refused = [old, now].flatMap((s) => [...s.exits.keys()].filter((e) => !e.endsWith('exit 0')).map((e) => `${s.name}: ${e}`));
  if (jobs && refused.length > 0) throw new Error(`a job's step was refused, so its time is not the job's: ${refused.join('; ')}`);
  const rows = names.map((name) => {
    const [a, b] = [old.ms.get(name) ?? [], now.ms.get(name) ?? []];
    return { event: name, n: b.length, oldP50: round(quantile(a, 0.5)), nowP50: round(quantile(b, 0.5)), oldP95: round(quantile(a, 0.95)), nowP95: round(quantile(b, 0.95)), timesP50: round(quantile(a, 0.5) / quantile(b, 0.5)) };
  });
  console.table(rows);
  const version = readJson<{ version: string }>(join(KIT, 'package.json'))?.version;
  const facts = { release, against: version, config, rounds, remoteLagMs: LAG_MS, load: { low: round(Math.min(...loads)), high: round(Math.max(...loads)) }, rows, exits: { old: Object.fromEntries(old.exits), now: Object.fromEntries(now.exits) } };
  console.log(toJson(facts.exits), toJson(facts.load));
  const out = arg('out', '');
  if (out) put(resolve(out), `${toJson(facts, { pretty: true })}\n`);
  rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}

main();
