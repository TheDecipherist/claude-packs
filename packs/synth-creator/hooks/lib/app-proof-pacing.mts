// P of app-proof (opt-in, `"appProof": { "pacing": true }`): a unit that runs the machine's real firmware feeds it its edits no faster than the
// machine's own panel could (rule edits-paced-like-the-panel). KWB-531: a rebuild's edit layer queued a parameter change every few ms into
// the emulated firmware's MIDI input; each was a 21 ms job for it, so it fell behind on everything it runs: the effects turned to mud, the
// sound paused for seconds after a drag, a held note dropped 27 dB through a fast knob drag (4 dB in one step). The unit's panel is a
// sampler: it reads each control once per scan and hands the firmware the newest value only. The report is the project's own gate's, on
// the launched app (a held note, fast drags through the window's peer, small host blocks):
//   "panel": { source, scan_ms, values_per_scan } where the panel's input path was read (the firmware or the service manual, tagged),
//   "pacing": { per_parameter_ms, across_ms, between: "dropped", counted_in: "time" } the pacer the edits pass through,
//   "blocks": [host block sizes tried, one of them 128 or less], "held": { worst_dropout_db, bound_db } over every template's fast drag,
//   "arp": { compared, moved } (a running arpeggio's steps against a reference pass) or a "[gap] ..." string with its reason,
//   "plants": { "flood": "red" } (every step queued, none dropped, seen to fail the held-note bound).
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const sub = (v: unknown): Obj => (isObj(v) ? v : {});
/** The largest host block a pacing gate must have tried: Ableton and Logic default to 128 or 256, and a pacer counted in blocks looks right
 *  at 512 only (KWB-531: two blocks were 21 ms at 512, 5.3 ms at 128). */
const SMALL_BLOCK = 128;
const PLANTS = ['flood'] as const;

/** Why a pacing report does not prove that the firmware is fed at its panel's rate, or null. */
export function pacingFault(r: Obj): string | null {
  const panel = sub(r['panel']);
  const pacing = sub(r['pacing']);
  const held = sub(r['held']);
  const seen = sub(r['plants']);
  const blocks = Array.isArray(r['blocks']) ? r['blocks'].filter(num) : [];
  const arp = r['arp'];
  const arpRow = sub(arp);
  const faults: (string | false)[] = [
    !(typeof panel['source'] === 'string' && /\[(FW|SCH|SVC|MAN|HW)\b/.test(panel['source'])) && 'it names no source for the panel\'s input path ("panel.source" with its [FW], [SCH], [SVC], [MAN] or [HW] tag): read how the machine\'s own controls reach its firmware before pacing anything',
    !(num(panel['scan_ms']) && panel['scan_ms'] > 0) && 'it states no panel scan ("panel.scan_ms"): the rate the machine\'s panel hands its firmware a value is what the pacer copies',
    !(num(pacing['per_parameter_ms']) && pacing['per_parameter_ms'] > 0) && 'it states no spacing per parameter ("pacing.per_parameter_ms")',
    !(num(pacing['across_ms']) && pacing['across_ms'] > 0) && 'it states no spacing across parameters ("pacing.across_ms"): a screen that moves two parameters at once, or two knobs, doubles the flood without it',
    pacing['between'] !== 'dropped' && 'the values between two sent are not dropped ("pacing.between": "dropped"): a queue only delays the flood; the firmware must see the newest value, as its panel scan would',
    pacing['counted_in'] !== 'time' && 'the spacing is not counted in time ("pacing.counted_in": "time"): a count of process calls is a different time at every host block',
    !blocks.some((b) => b <= SMALL_BLOCK) && `no host block of ${SMALL_BLOCK} samples or fewer was tried ("blocks"): a pacer that only works at 512 fails in a DAW`,
    !(num(held['worst_dropout_db']) && num(held['bound_db'])) && 'it did not measure a held note through fast drags ("held": { "worst_dropout_db", "bound_db" })',
    num(held['worst_dropout_db']) && num(held['bound_db']) && held['worst_dropout_db'] > held['bound_db'] && `a held note dropped ${held['worst_dropout_db']} dB through a fast drag, past its ${held['bound_db']} dB bound: the firmware is still flooded`,
    !(typeof arp === 'string' ? /^\[(gap|deferred)\]\s*\S/.test(arp) : num(arpRow['compared']) && arpRow['compared'] > 0 && arpRow['moved'] === 0) && 'a running arpeggio was not shown to keep its steps through a fast drag ("arp": { "compared" > 0, "moved": 0 }), or not set aside with a "[gap] ..." reason',
    ...PLANTS.filter((p) => seen[p] !== 'red').map((p) => `its gate was not seen red on "${p}" ("plants"): every step queued, none dropped, must fail the held-note bound`),
  ];
  return faults.find((f): f is string => typeof f === 'string') ?? null;
}

/** A passing report: what the selftest and the unit tests start from. */
export const PACING_PASSING: Readonly<Record<string, unknown>> = {
  verdict: 'pass',
  panel: { source: '[FW docs/firmware/knobs.md#knobs-scan] the A/D scan, a state every 2.4 to 5 ms', scan_ms: 21, values_per_scan: 1 },
  pacing: { per_parameter_ms: 21, across_ms: 21, between: 'dropped', counted_in: 'time' },
  blocks: [64, 128, 256],
  held: { worst_dropout_db: 5.2, bound_db: 12 },
  arp: { compared: 42, moved: 0 },
  plants: Object.fromEntries(PLANTS.map((p) => [p, 'red'])),
};
