// What a sync probe is held to (KWB-625): the cases, the judging of the onsets measured in audio, and the report time-gate reads.
// Pure: no file, no process. A probe's times are seconds. By default each onset must lie on the beat grid of the clock that case
// runs on, at its absolute place, not merely the right distance apart (a spacing test cannot see a phase error); a row may be
// judged another way (JUDGES) and may name its own measured lag (KWB-633).
import { JUDGES } from './time-manifest.mts';

export const REPORTS = 'build/evidence/**/sync-*.json';
export const reportName = (probe: string, key: string): string => `build/evidence/sync/sync-${probe}-${key}.json`;
export const PLANT = 'dead-clock';
const TOLERANCE_S = 0.005;
const MAX_STEP = 0.5;
const CHANGE_AT = 4;

export interface Case {
  name: string; source: 'host' | 'internal' | 'midi';
  /** The host's (or the cable's) tempo from each time on: [[seconds, bpm], ...]. */
  tempo: [number, number][];
  internalBpm?: number;
  /** A transport jump: at `at` seconds the host's position becomes `beat`. */
  locate?: { at: number; beat: number };
  seconds: number;
}

export const CASES: readonly Case[] = [
  ...[90, 120, 140].map((bpm): Case => ({ name: `host${bpm}`, source: 'host', tempo: [[0, bpm]], seconds: 8 })),
  { name: 'tempo-change', source: 'host', tempo: [[0, 120], [CHANGE_AT, 90]], seconds: 10 },
  { name: 'transport-jump', source: 'host', tempo: [[0, 120]], locate: { at: CHANGE_AT, beat: 17.5 }, seconds: 10 },
  { name: 'internal', source: 'internal', tempo: [[0, 150]], internalBpm: 100, seconds: 8 },
  { name: 'midi-clock', source: 'midi', tempo: [[0, 90]], seconds: 8 },
];

/** The beats a note value lasts ("1/4" is 1, "1/8." 0.75, "1/8T" a third, "2 BAR" 8), or null when it is none. */
export function beatsOf(division: string): number | null {
  const bars = /^(\d+) BAR( T)?$/.exec(division);
  if (bars) return Number(bars[1]) * 4 * (bars[2] ? 2 / 3 : 1);
  const note = /^(\d+)\/(\d+)([.T])?$/.exec(division);
  if (!note) return null;
  return (4 * Number(note[1])) / Number(note[2]) * (note[3] === '.' ? 1.5 : note[3] === 'T' ? 2 / 3 : 1);
}

const tempoAt = (c: Case, t: number): number => (c.source === 'internal' ? c.internalBpm ?? 120 : c.tempo.filter(([from]) => from <= t).at(-1)?.[1] ?? 120);

/** The beat position of the clock the case runs on, at `t` seconds. */
export function beatAt(c: Case, t: number): number {
  if (c.source === 'internal') return (t * (c.internalBpm ?? 120)) / 60;
  if (c.locate && t >= c.locate.at) return c.locate.beat + ((t - c.locate.at) * tempoAt(c, t)) / 60;
  return c.tempo.reduce((sum, [from, bpm], i) => sum + (Math.max(0, Math.min(t, c.tempo[i + 1]?.[0] ?? Infinity) - from) * bpm) / 60, 0);
}

/** How a row is judged ("judge" in design/time.json; "grid" when it says nothing):
 *    grid      every onset on the clock's absolute beats, one division apart (a synced step, a loop that restarts on the beat)
 *    period    onsets one division apart, placed anywhere (a free-running rate, a held key's loop)
 *    echo      "onsets" are the effect heard alone, "dry" the dry strikes: each echo comes one division after its strike
 *    duration  "spans" are [start, end] pairs: each lasts one division (an envelope time, a note length) */
export type Judge = (typeof JUDGES)[number];

/** A row's own lag, the machine's and measured, with where it comes from: an onset, or a span's end, may be this late. */
export interface Tolerance { lateClocks?: number; lateSeconds?: number; source: string }

export interface Law { judge?: Judge; tolerance?: Tolerance | null }

export interface Measured { onsets?: unknown; dry?: unknown; spans?: unknown; maxStep?: unknown }

const PERIODS = 4;   // the periods a case must hold to judge a long one: a recorded loop of bars at 90 BPM
const secondsOf = (beats: number, bpm: number): number => (beats * 60) / bpm;
const changeOf = (c: Case): number | null => c.locate?.at ?? c.tempo[1]?.[0] ?? null;

/** The case made long enough for `division` beats: at least PERIODS periods, two of them before a change and after it. */
export function caseFor(c: Case, division: number): Case {
  const bpmAt = (t: number): number => tempoAt(c, t);
  const was = changeOf(c);
  if (was === null) return { ...c, seconds: Math.max(c.seconds, Math.ceil(secondsOf(division, bpmAt(0)) * PERIODS) + 1) };
  const change = Math.max(was, Math.ceil(secondsOf(division, bpmAt(0)) * 2) + 1);
  const seconds = Math.max(c.seconds, change + Math.ceil(secondsOf(division, bpmAt(was)) * PERIODS) + 1);
  return {
    ...c, seconds, tempo: c.tempo.map(([from, bpm]): [number, number] => [from === 0 ? 0 : change, bpm]),
    ...(c.locate ? { locate: { ...c.locate, at: change } } : {}),
  };
}

const numbers = (value: unknown): number[] => (Array.isArray(value) ? value.filter((v): v is number => typeof v === 'number') : []);
const spansOf = (value: unknown): [number, number][] => (Array.isArray(value) ? value.map(numbers).filter((v) => v.length === 2).map((v): [number, number] => [v[0] ?? 0, v[1] ?? 0]) : []);

/** The seconds a thing may be late at `bpm`: the meter's own, and the row's lag (a MIDI clock is a 24th of a beat). */
const lateAt = (tolerance: Tolerance | null | undefined, bpm: number): number =>
  TOLERANCE_S + (tolerance?.lateSeconds ?? 0) + ((tolerance?.lateClocks ?? 0) * 60) / (bpm * 24);

/** Why the measured audio does not follow the case's clock at `division`, or null. */
export function judgeCase(c: Case, division: number, measured: Measured | null, law: Law = {}): string | null {
  const judge = law.judge ?? 'grid';
  const change = changeOf(c);
  // what was already on its way when the clock moved is let by: one division
  const settled = (t: number): boolean => change === null || t < change || t > change + secondsOf(division, tempoAt(c, t));
  const onsets = numbers(measured?.onsets).filter((t) => t > 0.001);
  const late = (t: number): number => lateAt(law.tolerance, tempoAt(c, t));
  if (late(c.seconds) >= secondsOf(division, tempoAt(c, c.seconds)) / 2) return 'its tolerance is half the division or more: nothing could be judged';
  const found = judge === 'duration' ? judgeSpans(c, division, spansOf(measured?.spans), late)
    : judge === 'echo' ? judgeEchoes(c, division, onsets, numbers(measured?.dry).filter(settled), late)
      : judgeOnsets(c, division, onsets.filter(settled), late, judge);
  if (found !== null) return found;
  const step = measured?.maxStep;
  if (typeof step !== 'number') return 'the probe gives no "maxStep" (the largest sample-to-sample jump, for clicks)';
  return step > MAX_STEP ? `a click: a jump of ${step.toFixed(2)} between two samples` : null;
}

/** Too few to judge: three in all, and two after a change. */
function few(times: readonly number[], c: Case, what: string): string | null {
  const change = changeOf(c);
  return times.length < 3 || (change !== null && times.filter((t) => t > change).length < 2) ? `only ${times.length} ${what}(s) to judge` : null;
}

function judgeOnsets(c: Case, division: number, onsets: readonly number[], late: (t: number) => number, judge: Judge): string | null {
  const short = few(onsets, c, 'onset');
  if (short) return short;
  if (judge === 'grid') {
    const off = onsets.find((t) => {
      const at = beatAt(c, t) / division;
      const after = ((at - Math.round(at)) * division * 60) / tempoAt(c, t);
      return after > late(t) || after < -TOLERANCE_S;
    });
    if (off !== undefined) return `the onset at ${off.toFixed(3)} s is at beat ${beatAt(c, off).toFixed(3)}, off the ${division}-beat grid`;
  }
  // a gap over the change holds two tempos, and over a locate two places: neither is a period
  const change = changeOf(c);
  const pairs = onsets.slice(1).map((t, i): [number, number] => [onsets[i] ?? 0, t])
    .filter(([a, b]) => b - a > 0.001 && (change === null || b < change || a > change));
  if (judge === 'period') {
    const slack = (t: number): number => late(t) - TOLERANCE_S + 2 * TOLERANCE_S;   // both ends are measured
    const bad = pairs.find(([a, b]) => Math.abs((b - a) - secondsOf(division, tempoAt(c, b))) > slack(b));
    return bad ? `the period from ${bad[0].toFixed(3)} s is ${(bad[1] - bad[0]).toFixed(3)} s, ${division} beats are ${secondsOf(division, tempoAt(c, bad[1])).toFixed(3)} s` : null;
  }
  const gaps = pairs.map(([a, b]) => beatAt(c, b) - beatAt(c, a)).sort((a, b) => a - b);
  const median = gaps[Math.floor(gaps.length / 2)] ?? 0;
  return Math.abs(median - division) > 0.05 * division ? `onsets are ${median.toFixed(3)} beats apart, the division is ${division}` : null;
}

/** Each thing that should last one division, from where to where: an echo after its strike, a span from its start. */
function lengths(c: Case, division: number, pairs: readonly [number, number][], late: (t: number) => number, what: string): string | null {
  const change = changeOf(c);
  const whole = pairs.filter(([a, b]) => change === null || b < change || a > change);
  const short = few(whole.map(([a]) => a), c, what);
  if (short) return short;
  const bad = whole.find(([a, b]) => {
    const over = (b - a) - secondsOf(division, tempoAt(c, a));
    return over > late(a) || over < -TOLERANCE_S;
  });
  return bad ? `the ${what} at ${bad[0].toFixed(3)} s is ${(bad[1] - bad[0]).toFixed(3)} s long, ${division} beats are ${secondsOf(division, tempoAt(c, bad[0])).toFixed(3)} s` : null;
}

const judgeSpans = (c: Case, division: number, spans: readonly [number, number][], late: (t: number) => number): string | null =>
  lengths(c, division, spans, late, 'span');

/** Wet against dry: after each dry strike, the first sound of the effect alone. */
function judgeEchoes(c: Case, division: number, wet: readonly number[], dry: readonly number[], late: (t: number) => number): string | null {
  if (!dry.length) return 'an echo is judged against the dry strikes: the probe gives no "dry"';
  const pairs = dry.flatMap((d): [number, number][] => {
    const echo = wet.find((w) => w > d + 0.001);
    return echo === undefined || echo > c.seconds ? [] : [[d, echo]];
  });
  return lengths(c, division, pairs, late, 'echo');
}

export interface SyncReport { probe?: unknown; law?: unknown; code?: unknown; verdict?: unknown; plantRed?: unknown; cases?: Record<string, string> }

/** What a report was judged by, as one string: a row whose judge or tolerance changed since is measured again. */
export const lawOf = (row: { judge?: unknown; tolerance?: unknown }): string => JSON.stringify([row.judge ?? 'grid', row.tolerance ?? null]);

/** Why `report` does not prove the row whose code is `key` and whose law is `law`, or null. */
export function reportFault(report: SyncReport | null, key: string, law: string = lawOf({})): string | null {
  if (report === null) return 'no report for the code as it stands';
  if (report.code !== key) return `its report measured other code (${String(report.code).slice(0, 8)}, the code is ${key.slice(0, 8)}): measure again`;
  if ((report.law ?? lawOf({})) !== law) return 'its report was judged by another "judge" or "tolerance": measure again';
  const missing = CASES.filter((c) => report.cases?.[c.name] !== 'pass').map((c) => c.name);
  if (missing.length) return `not passed: ${missing.join(', ')}`;
  if (report.plantRed !== true) return 'its planted dead clock was not seen red';
  return report.verdict === 'pass' ? null : `it says "${String(report.verdict)}"`;
}
