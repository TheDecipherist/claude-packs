// The drivers of the synth-kit-faults corpus (test/fixtures/synth-kit-faults/<hook>/KF-<n>.json): one per kind of check a case
// holds, each giving what the check saw as text and whether it is what the case wants. A case is the input of one vsynthgt kit
// fault (docs/workorders/synth-kit-faults/triage.md), so a driver runs the kit's code as the project met it: an installed hook
// through the runner, a library or tool function called with the case's arguments, or time-guard's `run` over a timed sequence.
import { cpSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { put } from '../packs/base/hooks/lib/files.mts';
import { parseJson, toJson } from '../packs/base/hooks/lib/json.mts';
import { runHook } from '../packs/base/hooks/lib/selftest.mts';
import { fixture, git, withLayout } from './fixtures/installs.mts';

export const KIT = fileURLToPath(new URL('..', import.meta.url));

/** What a check wants of the text it saw: an exit status (hook), a pattern it must hold or must not hold, an exact value. */
export interface Want { status?: number; match?: string; noMatch?: string; equals?: unknown }
/** One timed call to time-guard's `run`: the event, its time in seconds from the case's start, and the commit age it reads, one
 *  for every worktree or one per worktree name. With `look`, the call reads a look planted in the guard's state folder as the
 *  detached look would leave it (minutes ago per worktree name), and git for anything it asks again. */
export interface TimedStep {
  event: Record<string, unknown>; at: number; commitMin?: number | Record<string, number> | null;
  look?: { commitMinAgo?: Record<string, number>; unsavedMinAgo?: Record<string, number>; ageS?: number };
}
export type Check = Want & (
  | { kind: 'hook'; hook: string; event: Record<string, unknown>; env?: Record<string, string> }
  | { kind: 'call'; module: string; export: string; args: unknown[] }
  | { kind: 'time'; steps: TimedStep[]; env?: Record<string, string>; cfg?: Record<string, unknown> }
);
export interface Case {
  kf: string; cluster: string; step: string; why: string;
  /** false while the step that fixes it has not landed: the case runs as todo, and its failure is the order's measure. */
  fixed: boolean;
  /** A refusal the hook exists for, kept red through every loosening; always judged. */
  truePositive?: boolean;
  files?: Record<string, string>; layout?: Record<string, unknown>; git?: boolean;
  /** true: the project's design/shape.json is the corpus's shared manifest, trimmed from vsynthgt's (`_shape.json`). */
  shape?: boolean;
  /** { "project path": "kit path" }: a kit file copied in as the branch has it (a check the fixture leaves out). */
  kitFiles?: Record<string, string>;
  checks: Check[];
}

/** The corpus folder; a file in it whose name starts with `_` is shared data, not a case. */
export const CORPUS = join(KIT, 'test/fixtures/synth-kit-faults');
/** What one check saw, and whether it is what the case wants. */
export interface Seen { ok: boolean; saw: string }

/** Every `{dir}` in a string, an array or an object's values, as the case's project folder. */
export function filled<T>(value: T, dir: string): T {
  const text = toJson(value).replaceAll('{dir}', dir.replaceAll('\\', '/'));
  return parseJson<T>(text) ?? value;   // a round trip of a value toJson just wrote: same shape, T holds
}

/** The case's project: a copy of the install that holds every pack's hooks, with the case's layout keys, files and git. */
export function projectOf(c: Case): string {
  const dir = fixture('all-packs');
  if (c.layout) withLayout(dir, filled(c.layout, dir));
  if (c.shape) cpSync(join(CORPUS, '_shape.json'), join(dir, 'design/shape.json'));
  for (const [rel, from] of Object.entries(c.kitFiles ?? {})) cpSync(join(KIT, from), join(dir, rel));
  for (const [rel, text] of Object.entries(c.files ?? {})) put(join(dir, filled(rel, dir)), filled(text, dir));
  if (c.git) { git(dir, 'init', '-q', '-b', 'main'); git(dir, 'add', '-A'); git(dir, 'commit', '-q', '-m', 'case'); }
  return dir;
}

function judged(saw: string, want: Want, status?: number | null): Seen {
  const fails = [
    want.status !== undefined && status !== want.status,
    want.match !== undefined && !new RegExp(want.match).test(saw),
    want.noMatch !== undefined && new RegExp(want.noMatch).test(saw),
    want.equals !== undefined && saw !== (typeof want.equals === 'string' ? want.equals : toJson(want.equals)),   // a call's string is seen as itself
  ];
  return { ok: !fails.some(Boolean), saw: status === undefined ? saw : `status ${status}: ${saw}` };
}

type Driver<K extends Check['kind']> = (check: Extract<Check, { kind: K }>, dir: string) => Promise<Seen>;

/** The hook's process gets the case's environment on top of this one's (runHook hands it process.env), put back after the call. */
function withEnv<T>(env: Readonly<Record<string, string>>, run: () => T): T {
  const before = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  Object.assign(process.env, env);
  try { return run(); } finally {
    for (const [k, v] of Object.entries(before)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
}

const hookDriver: Driver<'hook'> = async (check, dir) => {
  const r = withEnv(filled(check.env ?? {}, dir), () => runHook(join(dir, '.claude/hooks', `${check.hook}.mjs`), dir, filled(check.event, dir)));
  return judged(`${r.stderr}${r.stdout}`.trim(), check, r.status);
};

const PACK_FILE = /^packs\/[^/]+\/(hooks|tools)\/(.+)\.mts$/;
/** A pack's hook or tool module as the project's install holds it (a pack's `./lib/` imports resolve only there, beside base's
 *  lib), else the kit's own file: a test rig, a base tool. */
export function moduleIn(dir: string, rel: string): string {
  const m = PACK_FILE.exec(rel);
  const installed = m ? join(dir, '.claude', m[1] ?? '', `${m[2] ?? ''}.mjs`) : null;
  return pathToFileURL(installed && existsSync(installed) ? installed : join(KIT, rel)).href;
}

const callDriver: Driver<'call'> = async (check, dir) => {
  const mod: Record<string, unknown> = await import(moduleIn(dir, check.module));
  const fn = mod[check.export];
  if (typeof fn !== 'function') throw new Error(`case setup: ${check.module} exports no function ${check.export}`);
  const result: unknown = await fn(...filled(check.args, dir));
  return judged(typeof result === 'string' ? result : toJson(result), check);
};

const WORKTREES = '.claude/worktrees';
/** The commit age a step gives `run`: one number, or the worktree's own by its name, null for a worktree the step does not name. */
const commitAge = (given: TimedStep['commitMin']): number | null | ((wt: string) => number | null) =>
  given === null || given === undefined || typeof given === 'number' ? given ?? null : (wt) => given[basename(wt)] ?? null;

/** A look as the detached look leaves it, at `now`, each worktree's time `minutes ago` by name. */
function plantLook(stateDir: string, dir: string, look: NonNullable<TimedStep['look']>, now: number): void {
  const times = (ago: Record<string, number> = {}): Record<string, number> =>
    Object.fromEntries(Object.entries(ago).map(([name, min]) => [join(dir, WORKTREES, name), now - min * 60]));
  const at = now - (look.ageS ?? 0);
  put(join(stateDir, 'look.json'), toJson({ at, findings: [], unsaved: times(look.unsavedMinAgo), commit: times(look.commitMinAgo) }));
}

const timeDriver: Driver<'time'> = async (check, dir) => {
  const tg = await import(moduleIn(dir, 'packs/synth-creator/hooks/time-guard.mts'));
  const { placeOf } = await import(moduleIn(dir, 'packs/synth-creator/hooks/lib/time-state.mts'));
  const env = { ...process.env, TMPDIR: join(dir, 'tmp'), ...filled(check.env ?? {}, dir) };
  const state = {};
  const start = Math.floor(Date.now() / 1000);
  const said: string[] = [];
  for (const step of check.steps) {
    const now = start + step.at;
    const place = placeOf(dir, env);
    if (step.look) plantLook(place.stateDir, dir, step.look, now);
    const rows = step.look ? null : [];
    const opts = { place, cfg: { ...tg.DEFAULTS, ...check.cfg }, self: '', sessionPid: 0, now, rows, own: null, state, worktrees: step.look ? null : {}, commitMin: commitAge(step.commitMin) };
    said.push(...tg.run(filled(step.event, dir), opts));
  }
  return judged(said.join('\n'), check);
};

const DRIVERS: { [K in Check['kind']]: Driver<K> } = { hook: hookDriver, call: callDriver, time: timeDriver };

/** The check run by its kind's driver. */
export function runCheck(check: Check, dir: string): Promise<Seen> {
  const drive = DRIVERS[check.kind] as Driver<typeof check.kind>;   // the table is keyed by kind; TypeScript cannot narrow a lookup by a union key
  return drive(check as never, dir);
}
