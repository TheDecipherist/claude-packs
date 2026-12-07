// The states of a look report (KWB-423): a look is measured on the states the app really opens in, not only on a state the gate staged.
// A page passed its census, words, units and overlap rows on a state the gate built itself while the user's fresh open showed raw values
// ("0.35", "220.607 HZ"), "SLOT 6" and a label over an axis label. A report carries:
//   "states": { "fresh-open": { "census": "pass", "words": "pass", "units": "pass", "overlap": "pass" },
//               "factory-presets": { "checked": 292, "total": 292, "census": "pass", "words": "pass", "units": "pass", "overlap": "pass" },
//               "staged": { ... } }                      (a staged reference state is allowed, never alone)
//   "states_plants": { "staged-state-only": "red" }
// The staged state may be added; it never stands for the other two. No file and no git here: look-gate asks git, this judges.

/** The rows each real state must pass. */
export const STATE_ROWS: readonly string[] = ['census', 'words', 'units', 'overlap'];
/** The real states a report must measure, besides any staged one. */
export const REAL_STATES: readonly string[] = ['fresh-open', 'factory-presets'];
/** The plant the states gate must have been seen red on. */
export const STATES_PLANT = 'staged-state-only';

type Obj = Record<string, unknown>;
const isObject = (v: unknown): v is Obj => v !== null && typeof v === 'object' && !Array.isArray(v);
const listed = (names: readonly string[]): string => names.map((n) => `"${n}"`).join(', ');

/** Why a report's states do not let it pass, or null. `off` is a look that declares `"states": false` (no app to open). */
export function statesFault(states: unknown, plants: unknown): string | null {
  if (!isObject(states) || !Object.keys(states).length) {
    return 'it has no "states": the census, words, units and overlap rows are measured on the state the app opens in ("fresh-open") and on every factory preset\'s state ("factory-presets"), besides any staged reference state';
  }
  const absent = REAL_STATES.filter((s) => !isObject(states[s]));
  if (absent.length) return `its "states" holds ${listed(Object.keys(states))}, but not ${listed(absent)}: a pass on a staged state alone proves the gate's own state, not the app's`;
  for (const name of REAL_STATES) {
    const row = states[name] as Obj;
    const bad = STATE_ROWS.filter((r) => row[r] !== 'pass');
    if (bad.length) return `state "${name}" does not pass ${listed(bad)} (each of ${listed(STATE_ROWS)} is "pass" on every real state)`;
  }
  const presets = states['factory-presets'] as Obj;
  const [checked, total] = [presets['checked'], presets['total']];
  if (typeof checked !== 'number' || typeof total !== 'number' || total < 1 || checked !== total) return `"factory-presets" checked ${String(checked)} of ${String(total)}: every factory preset's state is measured ("checked" equals "total", above 0)`;
  const seen = isObject(plants) ? plants : {};
  if (seen[STATES_PLANT] !== 'red') return `its states gate was not seen red on "${STATES_PLANT}" ("states_plants"): a report with only a staged state must fail`;
  return null;
}

/** A passing report's states and plants, for the selftest and the unit tests to start from (KWB-423). */
export const STATES = {
  states: { 'fresh-open': { census: 'pass', words: 'pass', units: 'pass', overlap: 'pass' },
    'factory-presets': { checked: 12, total: 12, census: 'pass', words: 'pass', units: 'pass', overlap: 'pass' } },
  states_plants: { 'staged-state-only': 'red' },
};
