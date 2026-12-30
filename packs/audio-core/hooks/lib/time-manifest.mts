// The time-destinations manifest, design/time.json (KWB-625): every timed parameter and block of an audio project, each a row, kept
// from the first commit as design/shape.json is. The sync rules were text, and a whole synth was built where synced delays never
// followed the DAW. Read by time-law (writes), time-gate (landings) and doctor. It imports nothing, so the kit's own command reads
// it too; what a write adds is time-detect.mts.
//   { "destinations": [ { "id": "delay.left.time", "kind": "rhythm", "sync": ["host", "internal", "midi"],
//       "divisions": ["1/4", "1/8"], "default": "synced", "probe": "delay-left", "params": ["delay.left.time"],
//       "files": ["src/dsp/delay/**"] },
//     { "id": "chorus.predelay", "kind": "timbre", "reason": "a short comb: a tempo would retune it", "files": [...] } ] }
export const MANIFEST = 'design/time.json';
/** The order a timed part takes its tempo in: the DAW first, then our own clock, then a MIDI clock on a cable. */
export const SYNC_ORDER = ['host', 'internal', 'midi'] as const;
/** What shows a block takes its tempo from the one clock (synthcore's core::CoreHost). */
/** The ways a row's audio is judged (sync-report.mts says what each holds it to). */
export const JUDGES = ['grid', 'period', 'echo', 'duration'] as const;
export const CLOCK = /\bcore::(?:Tempo|CoreHost)\b|\b(?:hostTempo|syncTempo|syncedMs|syncedHz|tempoNow|readTransport)\b/;

export interface Destination {
  id?: unknown; kind?: unknown; reason?: unknown; sync?: unknown; divisions?: unknown; default?: unknown; probe?: unknown;
  params?: unknown; files?: unknown; judge?: unknown; tolerance?: unknown;
}
export interface TimeManifest { destinations?: Destination[] }

export const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);
export const rows = (manifest: TimeManifest | null): Destination[] => (Array.isArray(manifest?.destinations) ? manifest.destinations : []);
export const rhythm = (manifest: TimeManifest | null): Destination[] => rows(manifest).filter((r) => r.kind === 'rhythm');

const filled = (value: unknown): boolean => typeof value === 'string' && value.trim() !== '';

const lag = (value: unknown): boolean => value === undefined || (typeof value === 'number' && value >= 0);
function isTolerance(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const { lateClocks, lateSeconds, source, ...other } = value as Record<string, unknown>;
  return Object.keys(other).length === 0 && filled(source) && lag(lateClocks) && lag(lateSeconds) && (lateClocks ?? lateSeconds) !== undefined;
}

/** What is wrong with one row by itself. */
function rowFaults(row: Destination): string[] {
  const id = filled(row.id) ? String(row.id) : '(a row with no id)';
  const said: string[] = [];
  const no = (text: string): void => { said.push(`${id}: ${text}`); };
  if (!filled(row.id)) no('needs an "id"');
  if (row.kind !== 'rhythm' && row.kind !== 'timbre') { no('"kind" is "rhythm" or "timbre"'); return said; }
  if (!strings(row.files).length) no('"files" names the source it is built in (globs)');
  if (row.kind === 'timbre') { if (!filled(row.reason)) no('a timbre row says in "reason" why it must not follow tempo'); return said; }
  if (strings(row.sync).join(',') !== SYNC_ORDER.join(',')) no(`"sync" is ${JSON.stringify(SYNC_ORDER)}: the DAW first, then internal, then MIDI clock`);
  if (!strings(row.divisions).length) no('"divisions" lists its note values (append-only: a saved patch holds the index)');
  if (!filled(row.default)) no('"default" says how it opens ("synced" or "free", by what it is: sync-is-a-mode)');
  if (!filled(row.probe)) no('"probe" names its sync probe');
  if (row.judge !== undefined && !(JUDGES as readonly unknown[]).includes(row.judge)) no(`"judge" is one of ${JSON.stringify(JUDGES)}`);
  if (row.tolerance !== undefined && !isTolerance(row.tolerance)) no('"tolerance" is {"lateClocks", "lateSeconds", "source"}: numbers of 0 or more, at least one, and where the lag comes from');
  return said;
}

/** What is wrong with a manifest: its rows, a repeated id, and a division list of `was` that was reordered or cut. */
export function manifestFaults(manifest: TimeManifest | null, was: TimeManifest | null = null): string[] {
  if (manifest === null || !Array.isArray(manifest.destinations)) return [`${MANIFEST} is not JSON with a "destinations" list`];
  const said = rows(manifest).flatMap(rowFaults);
  const ids = rows(manifest).map((r) => String(r.id));
  for (const id of new Set(ids.filter((v, i) => ids.indexOf(v) !== i))) said.push(`${id}: two rows have this id`);
  for (const old of rows(was)) {
    const now = rows(manifest).find((r) => r.id === old.id);
    const kept = strings(now?.divisions);
    if (now && strings(old.divisions).some((d, i) => kept[i] !== d)) said.push(`${String(old.id)}: "divisions" is append-only: a saved patch holds the index`);
  }
  return said;
}

