// What a sync probe is held to (KWB-625): the cases, the judging of the onsets measured in audio, and the report time-gate reads.
// Pure: no file, no process. A probe's onsets are seconds; each must lie on the beat grid of the clock that case runs on, at its
// absolute place, not merely the right distance apart (a spacing test cannot see a phase error).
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

export interface Measured { onsets?: unknown; maxStep?: unknown }

/** Why the measured onsets do not follow the case's clock at `division`, or null. */
export function judgeCase(c: Case, division: number, measured: Measured | null): string | null {
  const onsets = Array.isArray(measured?.onsets) ? measured.onsets.filter((v): v is number => typeof v === 'number') : [];
  const change = c.locate?.at ?? (c.tempo.length > 1 ? CHANGE_AT : null);
  // a repeat already on its way when the clock moves is let by: one division
  const settled = onsets.filter((t) => t > 0.001 && (change === null || t < change || t > change + (division * 60) / tempoAt(c, t)));
  if (settled.length < 3 || (change !== null && settled.filter((t) => t > change).length < 2)) return `only ${settled.length} onset(s) to judge`;
  const off = settled.find((t) => {
    const at = beatAt(c, t) / division;
    return (Math.abs(at - Math.round(at)) * division * 60) / tempoAt(c, t) > TOLERANCE_S;
  });
  if (off !== undefined) return `the onset at ${off.toFixed(3)} s is at beat ${beatAt(c, off).toFixed(3)}, off the ${division}-beat grid`;
  const gaps = settled.slice(1).map((t, i) => beatAt(c, t) - beatAt(c, settled[i] ?? 0)).filter((g) => g > 0.001).sort((a, b) => a - b);
  const median = gaps[Math.floor(gaps.length / 2)] ?? 0;
  if (Math.abs(median - division) > 0.05 * division) return `onsets are ${median.toFixed(3)} beats apart, the division is ${division}`;
  const step = measured?.maxStep;
  if (typeof step !== 'number') return 'the probe gives no "maxStep" (the largest sample-to-sample jump, for clicks)';
  return step > MAX_STEP ? `a click: a jump of ${step.toFixed(2)} between two samples` : null;
}

export interface SyncReport { probe?: unknown; code?: unknown; verdict?: unknown; plantRed?: unknown; cases?: Record<string, string> }

/** Why `report` does not prove the row whose code is `key`, or null. */
export function reportFault(report: SyncReport | null, key: string): string | null {
  if (report === null) return 'no report for the code as it stands';
  if (report.code !== key) return `its report measured other code (${String(report.code).slice(0, 8)}, the code is ${key.slice(0, 8)}): measure again`;
  const missing = CASES.filter((c) => report.cases?.[c.name] !== 'pass').map((c) => c.name);
  if (missing.length) return `not passed: ${missing.join(', ')}`;
  if (report.plantRed !== true) return 'its planted dead clock was not seen red';
  return report.verdict === 'pass' ? null : `it says "${String(report.verdict)}"`;
}
