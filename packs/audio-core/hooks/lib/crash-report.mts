// What crash-gate reads of a crash report and of the layout, with no git and no file: the hook asks git, this judges (KWB-570).
import type { Layout } from './types.d.mts';

/** Every case the report owes; only WAIVABLE ones may say `"none": "[deferred] why"`. */
export const CASES: readonly string[] = ['duplicate', 'reload', 'prepare', 'hostile-state', 'editor', 'instances'];
const WAIVABLE: readonly string[] = ['editor', 'instances'];
export const DEFAULT_REPORT = 'build/evidence/**/crash*.json';
const CODE_FOLDERS: readonly string[] = ['app', 'audio', 'engines', 'dsp', 'params'];
const FALLBACK: readonly string[] = ['src/**', 'Source/**'];

/** `declared`: the layout has its own `crash` settings, so the project is a plug-in with no search for one. */
export interface CrashGate { off: boolean; declared: boolean; code: readonly string[]; report: readonly string[] }
export interface Case { verdict?: unknown; plant?: unknown; none?: unknown }
export interface Report { code?: unknown; verdict?: unknown; sanitizers?: unknown; hardened?: unknown; cases?: Record<string, Case>; pluginval?: { verdict?: unknown; strictness?: unknown; why?: unknown } }

/** The gate a layout asks for: its own `crash` settings, else the code folders it has; `false` turns it off. */
export function gateOf(layout: Layout): CrashGate {
  const set = layout['crash'];
  const own = (set && typeof set === 'object' ? set : {}) as { code?: string[]; report?: string | string[] };
  const folders = CODE_FOLDERS.map((name) => layout.folders?.[name]?.path).filter((p): p is string => !!p).map((p) => `${p.replace(/\/+$/, '')}/**`);
  return { off: set === false, declared: !!set && typeof set === 'object', code: own.code ?? (folders.length ? folders : FALLBACK), report: [own.report ?? DEFAULT_REPORT].flat() };
}

function caseFault(name: string, c: Case | undefined): string | null {
  if (!c) return `case "${name}" is missing`;
  if (c.none !== undefined) return WAIVABLE.includes(name) && /^\[(gap|deferred)\] \S/.test(String(c.none)) ? null : `case "${name}" cannot be left out like that`;
  if (c.verdict !== 'pass') return `case "${name}" says "${String(c.verdict)}"`;
  if (c.plant !== 'red') return `case "${name}" has no planted fault seen red`;
  return null;
}

function pluginvalFault(p: Report['pluginval']): string | null {
  if (!p) return 'no "pluginval" entry: run it at strictness 10, or say it is not installed';
  if (p.verdict === 'missing') return typeof p.why === 'string' && p.why.trim() ? null : 'pluginval is "missing" with no "why"';
  if (p.verdict !== 'pass') return `pluginval says "${String(p.verdict)}"`;
  return typeof p.strictness === 'number' && p.strictness >= 10 ? null : 'pluginval ran below strictness 10';
}

/** Why the report does not let this code out, or null. */
export function faultOf(report: Report | null, key: string, path: string): string | null {
  if (report === null || typeof report !== 'object') return `${path} is not JSON`;
  if (report.code !== key) return `${path} tested code ${String(report.code).slice(0, 8)}, but the code is ${key.slice(0, 8)}: run the crash test again`;
  const sanitizers = Array.isArray(report.sanitizers) ? report.sanitizers : [];
  if (!sanitizers.includes('address') || !sanitizers.includes('undefined')) return `${path} was not run under the address and undefined sanitizers`;
  if (report.hardened !== true) return `${path} was not run with the hardened standard library`;
  for (const name of CASES) {
    const no = caseFault(name, report.cases?.[name]);
    if (no) return `${path}: ${no}`;
  }
  const no = pluginvalFault(report.pluginval);
  if (no) return `${path}: ${no}`;
  return report.verdict === 'pass' ? null : `${path} says "${String(report.verdict)}"`;
}

/** One report file found on the ref: its path, and its parsed JSON (null when it is not JSON). */
export interface Found { path: string; report: Report | null }

/** The fault of the report for this code, by its own `code` key, never by file time; a passing one wins. */
export function judge(found: readonly Found[], gate: CrashGate, key: string, ref: string): string | null {
  const sorted = [...found].sort((a, b) => a.path.localeCompare(b.path));
  const mine = sorted.filter((f) => f.report?.code === key);
  if (mine.some((f) => faultOf(f.report, key, f.path) === null)) return null;
  const pick = mine.at(-1) ?? sorted.at(-1);
  return pick ? faultOf(pick.report, key, pick.path) : `no crash report at ${gate.report.join(' or ')} on ${ref}`;
}
