// What cpu-gate reads of a CPU report and of the layout, with no git and no file: the hook asks git, this judges (KWB-264).
import type { Layout } from './types.d.mts';

/** The house budget: the worst block within half its deadline (cpu-worst-case-per-block). */
export const BUDGET = 0.5;
/** The report's default place: the old single file, and any cpu*.json a run wrote under build/evidence. */
export const DEFAULT_REPORT = 'build/evidence/**/cpu*.json';
const AUDIO_FOLDERS: readonly string[] = ['audio', 'engines', 'dsp'];

/** The project's CPU gate, its defaults settled. */
/** `report` is one path or glob, or a list of them: build/evidence is write-once, so each run writes a new file and the gate reads the one for the code as it stands (KWB-472). */
export interface CpuGate { code: readonly string[]; report: readonly string[]; budget: number }
export interface Report { code?: unknown; verdict?: unknown; worst?: unknown; threads?: unknown }

const pct = (share: number): string => `${Math.round(share * 100)} %`;

/** The gate a layout asks for: its own `cpu` settings, else the audio folders it has. */
export function gateOf(layout: Layout): CpuGate {
  const own = (layout['cpu'] ?? {}) as Partial<Omit<CpuGate, 'report'>> & { report?: string | string[] };
  const folders = AUDIO_FOLDERS.map((name) => layout.folders?.[name]?.path).filter((p): p is string => !!p).map((p) => `${p.replace(/\/+$/, '')}/**`);
  return { code: own.code ?? folders, report: [own.report ?? DEFAULT_REPORT].flat(), budget: typeof own.budget === 'number' ? own.budget : BUDGET };
}


/** One report file found on the ref: its path, and its parsed JSON (null when it is not JSON). */
export interface Found { path: string; report: Report | null }

/** The report for the code as it stands, by its own `code` key (never by file time); a pass is preferred among several, else the last by path. */
export function chooseReport(found: readonly Found[], gate: CpuGate, key: string): Found | null {
  const sorted = [...found].sort((a, b) => a.path.localeCompare(b.path));
  const mine = sorted.filter((f) => f.report !== null && typeof f.report === 'object' && f.report.code === key);
  return mine.find((f) => faultOf(f.report, gate, key, f.path) === null) ?? mine.at(-1) ?? sorted.at(-1) ?? null;
}

/** Why the report on `ref` does not let its audio code land, or null. */
export function faultOf(report: Report | null, gate: CpuGate, key: string, path = gate.report.join(' or ')): string | null {
  if (report === null || typeof report !== 'object') return `${path} is not JSON`;
  if (report.code !== key) return `${path} measured code ${String(report.code).slice(0, 8)}, but the audio code on the branch is ${key.slice(0, 8)}: measure again`;
  const worst = report.worst;
  if (typeof worst !== 'number' || !Number.isFinite(worst)) return `${path} has no "worst" (the worst block's share of its deadline)`;
  const threads = typeof report.threads === 'number' ? report.threads : 1;
  if (worst > gate.budget && threads <= 1) {
    return `the worst block takes ${pct(worst)} of its deadline on one core, over the ${pct(gate.budget)} budget: one core cannot hold this machine. ` +
      'Spread the voices over cores (the voices-spread-over-cores rule, the spread-voices-over-cores skill), or cut the cost, and measure again';
  }
  if (worst > gate.budget) return `the worst block takes ${pct(worst)} of its deadline with ${threads} threads, over the ${pct(gate.budget)} budget: cut the cost and measure again`;
  if (report.verdict !== 'pass') return `${path} says "${String(report.verdict)}"`;
  return null;
}
