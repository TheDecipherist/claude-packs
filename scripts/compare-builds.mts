// How long a real synth's builds take with no kit, under a published release and under this tree: a throwaway clone of the project for each,
// the same steps, the three taking turns. With no kit a build is a plain `cmake --build` on every core with the compiler cache off; with a
// kit it goes through that install's own build queue (a share of the cores, a low priority) and ccache, as its rules ask. Each side has its
// own cache, so nothing the machine compiled before counts. The project is only ever read.
//   node scripts/compare-builds.mts --project <a CMake project> --label "synth A" --target <its plugin> --file <a .cpp> --header <a .h>
// Before each side's turn it waits for the machine to calm down (--calm, a load; --settle, the most seconds), since 2.0 gives a build
// the cores the machine has free and the side before it just used them all.
//     [--define NAME=VALUE ...] [--release 1.8.2] [--rounds 3] [--out docs/performance/builds-a.json]
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { cpus, loadavg } from 'node:os';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { put, readText, scratchDir } from '../packs/base/hooks/lib/files.mts';
import { napSync } from '../packs/base/hooks/lib/governor-store.mts';
import { toJson } from '../packs/base/hooks/lib/json.mts';
import { CLI, git, sh } from './replay-lib.mts';

const arg = (name: string, fallback: string): string => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1] ?? fallback; };
const PROJECT = resolve(arg('project', ''));
const [FILE, HEADER, TARGET] = [arg('file', ''), arg('header', ''), arg('target', '')];
const DEFINES = process.argv.flatMap((a, i) => (a === '--define' ? [`-D${process.argv[i + 1] ?? ''}`] : []));
const BUILD = 'build/bench';
/** What is timed, in the order it happens in a round. */
const STEPS = ['first', 'worktree', 'one file', 'shared header', 'header back'] as const;
type Step = (typeof STEPS)[number];

interface Side { name: string; home: string; dir: string; queue: string | null; env: NodeJS.ProcessEnv; s: Map<Step, number[]> }

function side(name: string, cli: string | null, root: string): Side {
  const home = join(root, name);
  const dir = join(home, 'proj');
  const install = join(home, 'kit');   // beside the clone, which stays what the project's git holds
  mkdirSync(install, { recursive: true });
  const env: NodeJS.ProcessEnv = { ...process.env, CLAUDE_PACKS_CACHE: join(home, 'cache'), CLAUDE_PACKS_LSP: 'off', BUILDQ_DIR: join(home, 'queue'),
    CCACHE_DIR: join(home, 'ccache'), CCACHE_BASEDIR: home, CCACHE_NOHASHDIR: '1', CLAUDE_PROJECT_DIR: install };
  delete env['CLAUDE_PID'];
  if (cli === null) env['CCACHE_DISABLE'] = '1';
  else {
    const init = sh(`node ${cli} init --config synth-creator --dir ${install}`, install, env);
    if (init.status !== 0) throw new Error(`init failed: ${init.out}`);
  }
  git(root, 'clone', '-q', PROJECT, dir);
  return { name, home, dir, queue: cli === null ? null : join(install, '.claude/tools/buildq.mjs'), env, s: new Map() };
}

function must(s: Side, cwd: string, command: string[]): void {
  const [program = '', ...rest] = command;
  const r = spawnSync(program, rest, { cwd, env: s.env, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`${s.name}: ${command.join(' ')}: exit ${r.status}\n${`${r.stdout}${r.stderr}`.slice(-3000)}`);
}

/** Through the install's own queue, or straight, where there is none. */
const queued = (s: Side, command: string[]): string[] => (s.queue === null ? command : ['node', s.queue, ...command]);

function configure(s: Side, at: string): void {
  const launcher = ['C', 'CXX', 'OBJC', 'OBJCXX'].map((l) => `-DCMAKE_${l}_COMPILER_LAUNCHER=ccache`);   // off by CCACHE_DISABLE with no kit
  must(s, at, queued(s, ['cmake', '-S', '.', '-B', BUILD, '-G', 'Ninja', '-DCMAKE_BUILD_TYPE=RelWithDebInfo', ...launcher, ...DEFINES]));
}
const build = (s: Side, at: string): void => must(s, at, queued(s, ['cmake', '--build', BUILD, '--target', TARGET]));

function timed(s: Side, step: Step, work: () => void): void {
  const began = performance.now();
  work();
  const took = (performance.now() - began) / 1000;
  s.s.set(step, [...(s.s.get(step) ?? []), took]);
  console.log(`${s.name}: ${step}: ${took.toFixed(1)} s`);
}

/** One round of a side: a project built for the first time on the machine, a second worktree of it, then three edits there. */
function round(s: Side, k: number): void {
  rmSync(join(s.home, 'ccache'), { recursive: true, force: true });
  rmSync(join(s.dir, BUILD), { recursive: true, force: true });
  timed(s, 'first', () => { configure(s, s.dir); build(s, s.dir); });
  const wt = join(s.home, `w${k}`);
  git(s.dir, 'worktree', 'add', '-q', wt, '-b', `work/w${k}`);
  timed(s, 'worktree', () => { configure(s, wt); build(s, wt); });
  const before = readText(join(wt, HEADER)) ?? '';
  const edit = (file: string, name: string): void => put(join(wt, file), `${readText(join(wt, file)) ?? ''}\ninline constexpr int ${name} = ${k + 1};\n`);
  edit(FILE, 'kBenchFile');
  timed(s, 'one file', () => build(s, wt));
  edit(HEADER, 'kBenchHeader');
  timed(s, 'shared header', () => build(s, wt));
  put(join(wt, HEADER), before);
  timed(s, 'header back', () => build(s, wt));
  git(s.dir, 'worktree', 'remove', '--force', wt);
}

/** Waits until the 1-minute load is under --calm, at most --settle seconds. */
function settle(): void {
  const until = Date.now() + Number(arg('settle', '300')) * 1000;
  while ((loadavg()[0] ?? 0) > Number(arg('calm', '3')) && Date.now() < until) napSync(2000);
}

const median = (v: readonly number[]): number => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] ?? Number.NaN;
const tenth = (n: number): number => Math.round(n * 10) / 10;

function main(): void {
  for (const f of ['CMakeLists.txt', FILE, HEADER]) if (readText(join(PROJECT, f)) === null) throw new Error(`the project holds no ${f}`);
  const release = arg('release', '1.8.2');
  const rounds = Number(arg('rounds', '3'));
  const root = scratchDir('compare-builds-');
  const got = sh(`npm install --prefix ${join(root, 'release')} --no-audit --no-fund @thedecipherist/claude-packs@${release}`, root);
  if (got.status !== 0) throw new Error(got.out);
  const sides = [side('none', null, root), side('old', join(root, 'release/node_modules/@thedecipherist/claude-packs/bin/claude-packs.mjs'), root), side('now', CLI, root)];
  const loads: number[] = [];
  for (let k = 0; k < rounds; k += 1) {
    for (const s of [...sides.slice(k % 3), ...sides.slice(0, k % 3)]) { settle(); loads.push(loadavg()[0] ?? 0); round(s, k); }
  }
  const rows = STEPS.map((step) => ({ step, ...Object.fromEntries(sides.map((s) => [s.name, tenth(median(s.s.get(step) ?? []))])) }));
  console.table(rows);
  const all = Object.fromEntries(sides.map((s) => [s.name, Object.fromEntries([...s.s].map(([step, v]) => [step, v.map(tenth)]))]));
  const sources = git(PROJECT, 'ls-files', '*.cpp', '*.mm', '*.c').split('\n').filter(Boolean).length;
  const facts = { label: arg('label', 'a synth'), sources, release, rounds, cores: cpus().length, load: { low: tenth(Math.min(...loads)), high: tenth(Math.max(...loads)) }, rows, all };
  const out = arg('out', '');
  if (out) put(resolve(out), `${toJson(facts, { pretty: true })}\n`);
  rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}

main();
