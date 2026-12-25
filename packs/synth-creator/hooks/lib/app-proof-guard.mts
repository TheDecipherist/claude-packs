// G of app-proof (opt-in, `"appProof": { "guard": true }`): the unit's last stage is an output guard (rule output-guard-last-stage).
// A filter went unstable in a shipped synth and sent full-scale noise to the speakers for 30 s with nothing to stop, log or report it.
// The report is made by the project's own gate, on the unit's own output stage in a fresh process:
//   "limits": { peak_dbfs, rms_dbfs, held_s, fade_ms }, "legal": { peak_dbfs, rms_dbfs } (the loudest legal sound, under the limits),
//   "trips": { nan: {...}, runaway: {...} } each { muted, fade_ms, logged, banner, audio_thread_clean },
//   "legal_sound": { tripped: false, bit_exact: true }, "reset": { through: "peer", control, reopened: true },
//   "plants": { "nan-injected", "runaway-noise", "loud-legal-trips" } each seen red.
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const sub = (v: unknown): Obj => (isObj(v) ? v : {});
const PLANTS = ['nan-injected', 'runaway-noise', 'loud-legal-trips'] as const;
const TRIPS = ['nan', 'runaway'] as const;
/** The longest fade that is still a fade, not a pop: 5 ms by the rule, 20 ms as the most the ear takes for a mute. */
const FADE_MS = 20;

/** Why a guard report does not prove an output guard, or null. */
export function guardFault(r: Obj): string | null {
  const limits = sub(r['limits']);
  const legal = sub(r['legal']);
  const trips = sub(r['trips']);
  const sound = sub(r['legal_sound']);
  const reset = sub(r['reset']);
  const seen = sub(r['plants']);
  const faults: (string | false)[] = [
    !(num(limits['peak_dbfs']) && num(limits['rms_dbfs']) && num(limits['held_s']) && limits['held_s'] > 0) && 'it states no limits ("limits": { "peak_dbfs", "rms_dbfs", "held_s", "fade_ms" }): a guard with no stated ceiling and held time proves nothing',
    num(limits['peak_dbfs']) && limits['peak_dbfs'] > 12 && `its peak ceiling ${limits['peak_dbfs']} dBFS is past what a speaker survives (at most +12): the guard would never trip`,
    !(num(legal['peak_dbfs']) && num(legal['rms_dbfs'])) && 'it did not measure the loudest legal sound ("legal": { "peak_dbfs", "rms_dbfs" })',
    num(legal['peak_dbfs']) && num(limits['peak_dbfs']) && legal['peak_dbfs'] >= limits['peak_dbfs'] && `the loudest legal peak (${legal['peak_dbfs']} dBFS) is not under the peak limit (${limits['peak_dbfs']} dBFS)`,
    num(legal['rms_dbfs']) && num(limits['rms_dbfs']) && legal['rms_dbfs'] >= limits['rms_dbfs'] && `the loudest legal level (${legal['rms_dbfs']} dBFS rms) is not under the held limit (${limits['rms_dbfs']} dBFS): raise the limit to a stated value, never turn the trip off`,
    ...TRIPS.map((t) => {
      const row = sub(trips[t]);
      const fade = row['fade_ms'];
      return row['muted'] !== true ? `the ${t} trip did not mute the output ("trips.${t}.muted")`
        : !(num(fade) && fade > 0 && fade <= FADE_MS) ? `the ${t} trip faded in ${String(fade)} ms: a short fade (about 5 ms, at most ${FADE_MS}), never a hard cut and never slow`
        : row['logged'] !== true ? `the ${t} trip was not logged ("trips.${t}.logged"): a muted unit with no record is a second bug`
        : row['banner'] !== true ? `the ${t} trip showed no banner in the editor ("trips.${t}.banner"): the user must be told the sound was muted because of a bug`
        : row['audio_thread_clean'] !== true ? `the ${t} trip allocated, locked or wrote a file on the audio thread ("trips.${t}.audio_thread_clean"): set a flag, let a timer log it` : false;
    }),
    sound['tripped'] !== false && 'the loudest legal sound tripped the guard ("legal_sound.tripped": false): a guard that mutes a loud legal sound is a bug',
    sound['bit_exact'] !== true && 'a sound under the limits was changed by the guard ("legal_sound.bit_exact": true): while open, the gain is exactly 1',
    reset['through'] !== 'peer' && 'the reset control was not pressed through the window\'s peer ("reset.through": "peer")',
    reset['reopened'] !== true && 'the output did not come back after the reset ("reset.reopened")',
    ...PLANTS.filter((p) => seen[p] !== 'red').map((p) => `its gate was not seen red on "${p}" ("plants"): a gate never seen to fail proves nothing`),
  ];
  return faults.find((f): f is string => typeof f === 'string') ?? null;
}

/** A passing report: what the selftest and the unit tests start from. */
export const GUARD_PASSING: Readonly<Record<string, unknown>> = {
  verdict: 'pass',
  limits: { peak_dbfs: 6, rms_dbfs: -3, held_s: 0.5, fade_ms: 5 },
  legal: { peak_dbfs: -6, rms_dbfs: -14 },
  trips: Object.fromEntries(TRIPS.map((t) => [t, { muted: true, fade_ms: 5, logged: true, banner: true, audio_thread_clean: true }])),
  legal_sound: { tripped: false, bit_exact: true },
  reset: { through: 'peer', control: 'RESET', reopened: true },
  plants: Object.fromEntries(PLANTS.map((p) => [p, 'red'])),
};
