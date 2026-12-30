// What app-proof reads of the layout and of a proof's report, with no git and no file: the hook asks git, this judges.
// A synth was called 16 of 20 steps done while the app the user opens played no note, beeped at its keys, crashed on Bluetooth
// MIDI, changed nothing audible for most controls and never followed a patch change: every gate drove the engine or the page
// through a harness that wired its own inputs (KWB-372 to KWB-375, KWB-377). Each proof is a report the project's own gate
// writes, committed on the branch, at build/evidence/app/<name>.json by default:
//   launched (A): the processor as the standalone holder makes it, the user's stored state, no environment; a key and a MIDI
//                 note sound above a floor with factory content loaded; the key reaches the top-level window with nothing focused;
//                 the built bundle's Info.plist holds every usage description the app's features need.
//   controls (B): one control of each template on a loaded factory patch, through the real input path, changes a fresh note's
//                 audio, and a held note's where the control is live; the count moved is a floor that only rises; every control
//                 not moved has a tagged reason. Calls into an input queue are never audio.
//   follows  (C): after a load from each source, every surface's resolved state equals a fresh open on that patch, each render
//                 in a fresh process.
//   voices   (D): every patch plays its voice mode (mono, legato, poly) by the law the firmware or the spec gives.
//   layers   (E): a full-window layer (EDIT, SETTINGS) takes the window at an exact 16:9, aspect locked, as wide as the panel's
//                 window unless the display holds less, and closing it gives the panel's size and limits back (KWB-379).
//   acts     (F): every clickable element of the launched app (tab, choice control with its list open, pad, button, layer open and close) is
//                 pressed through the window's peer and its resolved state change read; acted N of M is a floor that only rises (KWB-424).
//   guard    (G): opt-in (appProof.guard true): the last stage mutes a NaN, a peak or a held runaway, logs and tells the user, and a loud legal sound passes (app-proof-guard.mts).
//   pacing   (P): opt-in (appProof.pacing true): a unit that runs the machine's firmware feeds it edits at its panel's rate, newest only, in time (app-proof-pacing.mts, KWB-531).
//   launched also takes the unit's headline feature from the layout (`appProof.launched.feature`) and hears it in the app with its own transport (KWB-426);
//   layers also needs each layer's way back by its own control, pressed through the peer (KWB-427).
// Every report: { "code": "<node .claude/hooks/app-proof.mjs --key <name>>", "verdict": "pass" | "fail", "plants": { ... } }.
import { guardFault, GUARD_PASSING } from './app-proof-guard.mts';
import { pacingFault, PACING_PASSING } from './app-proof-pacing.mts';
import { layers as layersFault } from './app-proof-layers.mts';
import { displayFault, entriesFault, picturesFault, resetFault } from './app-proof-behaviour.mts';
import type { Layout } from './types.d.mts';

export const KINDS = ['launched', 'controls', 'follows', 'voices', 'layers', 'acts', 'guard', 'pacing'] as const;
export type ProofKind = typeof KINDS[number];
/** A proof the project owes, its defaults settled. */
export interface Proof { name: ProofKind; code: readonly string[]; report: string; sources: readonly string[]; layers: readonly string[]; feature?: string; kinds: readonly string[]; entries: boolean; pictures: boolean; reset: boolean; display: boolean }
type Obj = Record<string, unknown>;

/** The layout folders whose code each proof covers, when the project names none; the editor's own folders are added by what they are (the caller passes `uiGlobs(layout)` from lib/layout.mts). */
const FOLDERS: Readonly<Record<ProofKind, readonly string[]>> = {
  launched: ['audio', 'engines', 'dsp', 'params', 'app', 'model', 'data', 'panel'],
  controls: ['audio', 'engines', 'dsp', 'params'],
  follows: ['app', 'model', 'params', 'panel'],
  voices: ['audio', 'engines'],
  layers: ['app', 'model', 'panel'],
  acts: [],
  guard: ['audio', 'dsp', 'app'],
  pacing: ['audio', 'app', 'params'],
};
/** The proofs the editor's code reaches: what the app plays on launch, what follows a load, the layers it opens. */
const EDITOR: ReadonlySet<ProofKind> = new Set(['launched', 'follows', 'layers', 'acts']);
/** The proofs owed only where the unit has the thing they prove: pacing, where the firmware runs (`guards.instrument.engine`), or
 *  `"appProof": { "pacing": true }`. Every other proof, and every part of one, is owed unless the layout turns it off (KWB-626). */
const OPT_IN: ReadonlySet<ProofKind> = new Set(['pacing']);
/** The load sources follows must cover unless the project names its own (a UI arrow or browser, a program change, a restored state). */
export const SOURCES: readonly string[] = ['ui', 'program-change', 'state'];
/** The full-window layers layers must cover unless the project names its own (the house EDIT and SETTINGS buttons). */
export const LAYERS: readonly string[] = ['edit', 'settings'];
/** The clickable kinds acts must press unless the project names its own (`appProof.acts.kinds`). */
export const ACT_KINDS: readonly string[] = ['tab', 'choice', 'pad', 'button', 'layer'];

const isObj = (v: unknown): v is Obj => v !== null && typeof v === 'object' && !Array.isArray(v);
const strings = (v: unknown): string[] | undefined => (Array.isArray(v) ? v.map(String) : undefined);

/** The proofs a layout owes (`editor`: the globs of the folders that draw the UI, which launched, follows and layers also cover): `appProof.<name>` false turns one off, an object names its code, report or sources. */
export function proofsOf(layout: Layout, editor: readonly string[] = []): Proof[] {
  const own = isObj(layout['appProof']) ? layout['appProof'] : {};
  const out: Proof[] = [];
  for (const name of KINDS) {
    // pacing is owed without asking where the layout declares the firmware runs in the unit (KWB-531: "we should have caught this automatically")
    const firmware = name === 'pacing' && ((layout['guards'] as { instrument?: { engine?: unknown } } | undefined)?.instrument?.engine === 'firmware');
    if (own[name] === false || (OPT_IN.has(name) && !own[name] && !firmware)) continue;
    const set = isObj(own[name]) ? own[name] : {};
    // controls.display reads what is drawn, so it is owed again when the drawing code changes (KWB-578)
    const drawn = name === 'controls' && set['display'] !== false;
    const named = [...FOLDERS[name], ...(drawn ? ['app', 'panel'] : [])].map((f) => layout.folders?.[f]?.path).filter((p): p is string => !!p).map((p) => `${p.replace(/\/+$/, '')}/**`);
    const folders = EDITOR.has(name) || drawn ? [...new Set([...named, ...editor])] : named;
    const code = strings(set['code']) ?? folders;
    if (!code.length) continue;
    out.push({ name, code, report: typeof set['report'] === 'string' ? set['report'] : `build/evidence/app/${name}.json`, sources: strings(set['sources']) ?? SOURCES, layers: strings(set['layers']) ?? LAYERS,
      kinds: strings(set['kinds']) ?? ACT_KINDS, entries: set['entries'] !== false, pictures: set['pictures'] !== false, reset: set['reset'] !== false, display: set['display'] !== false, ...(typeof set['feature'] === 'string' && set['feature'] ? { feature: set['feature'] } : {}) });
  }
  return out;
}

/** A passing report of each proof, its key aside: the shape each gate writes, and what the selftest and the unit tests start from. */
export const PASSING: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
  guard: GUARD_PASSING,
  pacing: PACING_PASSING,
  launched: {
    verdict: 'pass', holder: 'standalone', state: 'stored', env: [], content: 'factory', floor_dbfs: -60,
    key: { level_dbfs: -18, target: 'window', focus: 'none' }, midi: { level_dbfs: -16 },
    plist: { needs: ['NSMicrophoneUsageDescription', 'NSBluetoothAlwaysUsageDescription'], missing: [] },
    plants: { 'no-content': 'red', 'listener-on-editor': 'red', 'plist-key-missing': 'red' },
  },
  acts: {
    verdict: 'pass', through: 'peer', measure: 'resolved', acted: 40, total: 41, floor: 40,
    elements: { tab: { acted: 12, total: 12 }, choice: { acted: 9, total: 9, opened: 9 }, pad: { acted: 16, total: 16 }, button: { acted: 2, total: 3 }, layer: { acted: 1, total: 1 } },
    unacted: { 'rack button': '[gap] opens a host dialog' },
    plants: { 'tab-unhooked': 'red' },
  },
  controls: {
    verdict: 'pass', measure: 'audio', through: 'input', patch: 'factory 001', moved: 110, total: 111, floor: 110,
    templates: { knob: { fresh: true, live: true, held: true, reset: 'default' }, switch: { fresh: true, live: false } },
    unmoved: { 'tone 2 cutoff': '[gap] the filter block is off in this patch' },
    display: { raw_shown: 0, centred_ring: 'zero', mod_ring: 'live' }, // owed by default (KWB-626)
    plants: { 'unhooked-control': 'red', 'reset-to-bound-value': 'red', 'raw-value': 'red', 'ring-from-start': 'red', 'static-mod-ring': 'red' },
  },
  follows: {
    verdict: 'pass', compare: 'resolved', fresh_process: true, plants: { unfollowed: 'red', 'second-path': 'red', 'guessed-place': 'red', 'static-picture': 'red' },
    entries: Object.fromEntries(['header', 'keys', 'browser', 'program-change'].map((e) => [e, { via: 'loadPatch' }])), step: { place: 'remembered', bank_kept: true },
    pictures: { 'routing diagram': { parameter: 'routing', changed: true } }, // owed by default (KWB-626)
    sources: Object.fromEntries(['ui', 'program-change', 'state', 'palette'].map((s) => [s, { screen: 'same', lamps: 'same', 'edit-layer': 'same' }])),
  },
  voices: {
    verdict: 'pass', law: '[FW 0x1000] mono: the newest key alone; legato: a move; poly: a voice a key', patches: 64,
    modes: { poly: { patches: 40, failing: [] }, mono: { patches: 16, failing: [] }, legato: { patches: 8, failing: [] } },
    plants: { 'wrong-mode': 'red' },
  },
  layers: {
    verdict: 'pass',
    layers: Object.fromEntries(['edit', 'settings'].map((n) => [n, {
      before: { w: 1280, h: 400, min: { w: 640, h: 200 }, max: { w: 2560, h: 800 } }, display: { w: 2560, h: 1400 },
      open: { w: 1280, h: 720, aspect_locked: true }, return: { control: 'SOUND tab', through: 'peer' }, after: { w: 1280, h: 400, min: { w: 640, h: 200 }, max: { w: 2560, h: 800 } },
    }])),
    plants: { 'shape-not-applied': 'red', 'size-not-restored': 'red', 'no-way-back': 'red' },
  },
};

const listed = (names: readonly string[]): string => names.map((n) => `"${n}"`).join(', ');
/** The plants a report must say were seen red, each by name. */
function plantFault(report: Obj, wanted: readonly string[]): string | null {
  const seen = isObj(report['plants']) ? report['plants'] : {};
  const unseen = wanted.filter((p) => seen[p] !== 'red');
  return unseen.length ? `its gate was not seen red on ${listed(unseen)} ("plants"): a gate never seen to fail proves nothing` : null;
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const first = (...faults: (string | null | false)[]): string | null => faults.find((f): f is string => typeof f === 'string') ?? null;

/** A: the launched app (KWB-372). */
function featureFault(r: Obj, name: string | undefined): string | false {
  if (!name) return false;
  const f = isObj(r['feature']) ? r['feature'] : {};
  if (f['name'] !== name) return `the unit's headline feature "${name}" (layout appProof.launched.feature) was not measured in the launched app ("feature": { "name": "${name}", ... })`;
  if (f['transport'] !== 'own') return `the feature "${name}" ran on a transport the harness drove ("feature.transport": "own"): the app the user opens starts its own clock, and the feature must be heard on it`;
  if (!num(f['delta_db']) || !num(f['floor_db']) || f['delta_db'] < f['floor_db']) return `the feature "${name}" changed the launched app's audio by ${String(f['delta_db'])} dB against a floor of ${String(f['floor_db'])} dB: it must be audible, on against off`;
  return typeof (isObj(r['plants']) ? r['plants'] : {})['feature-off'] === 'string' && (r['plants'] as Obj)['feature-off'] === 'red' ? false : `its gate was not seen red on "feature-off" ("plants"): a feature gate never seen to fail proves nothing`;
}
function launched(r: Obj, proof: Proof): string | null {
  const floor = r['floor_dbfs'];
  const key = isObj(r['key']) ? r['key'] : {};
  const midi = isObj(r['midi']) ? r['midi'] : {};
  const plist = isObj(r['plist']) ? r['plist'] : null;
  const env = strings(r['env']);
  const quiet = (what: string, level: unknown): string | false => (!num(floor) || !num(level) || level < floor) &&
    `a ${what} gave ${String(level)} dBFS against a floor of ${String(floor)}: the app as the user opens it must sound`;
  return first(
    r['holder'] !== 'standalone' && 'the processor was not built as the standalone holder makes it ("holder": "standalone"): a gate that builds its own processor and wires its own content proves the harness',
    (env === undefined || env.length > 0) && `it ran with environment variables: ${(env ?? ['(not listed)']).join(', ')}; the Dock and the rack set none ("env": [])`,
    r['state'] !== 'stored' && 'it did not start from the user\'s stored state ("state": "stored")',
    r['content'] !== 'factory' && 'it played without the factory content loaded as the app loads it ("content": "factory")',
    quiet('MIDI note', midi['level_dbfs']),
    quiet('computer-keyboard key', key['level_dbfs']),
    key['target'] !== 'window' && 'the key was not sent to the top-level window\'s peer ("key.target": "window"): a listener on the editor beeps when nothing is focused',
    key['focus'] !== 'none' && 'the key was sent with something focused ("key.focus": "none"): the user presses it with nothing focused',
    plist === null && 'it did not read the built bundle\'s Info.plist ("plist": { "needs": [...], "missing": [] })',
    plist !== null && (strings(plist['missing']) ?? ['(not read)']).length > 0 && `the built bundle\'s Info.plist lacks ${(strings(plist['missing']) ?? ['(not read)']).join(', ')}: macOS kills the app the first time it touches that service`,
    plantFault(r, ['no-content', 'listener-on-editor', 'plist-key-missing']),
    featureFault(r, proof.feature),
  );
}

const TAGGED = /^\s*\[[^\]]+\]\s*\S/;
/** B: every control kind reaches the audio (KWB-373). */
function controls(r: Obj, proof: Proof, previous: Obj): string | null {
  const templates = isObj(r['templates']) ? Object.entries(r['templates']).map(([n, t]) => [n, isObj(t) ? t : {}] as const) : [];
  const deaf = templates.filter(([, t]) => t['fresh'] !== true).map(([n]) => n);
  const unheld = templates.filter(([, t]) => t['live'] === true && t['held'] !== true).map(([n]) => n);
  const [moved, total, floor] = [r['moved'], r['total'], r['floor']];
  const reasons = isObj(r['unmoved']) ? Object.values(r['unmoved']).filter((v) => typeof v === 'string' && TAGGED.test(v)).length : 0;
  const untagged = num(moved) && num(total) ? total - moved - reasons : 0;
  return first(
    r['measure'] !== 'audio' && 'it counts calls, not audio ("measure": "audio"): a write that reached the input queue is never a change in the sound',
    r['through'] !== 'input' && 'it did not move each control through its real input path ("through": "input")',
    (typeof r['patch'] !== 'string' || !r['patch']) && 'it names no loaded factory patch ("patch")',
    !templates.length && 'it moved no control template ("templates": one control of each)',
    deaf.length > 0 && `a fresh note's audio did not change for ${listed(deaf)}`,
    unheld.length > 0 && `a held note did not follow ${listed(unheld)}, live by the firmware or the spec`,
    (!num(moved) || !num(total) || !num(floor)) && 'it holds no "moved", "total" and "floor"',
    num(moved) && num(floor) && moved < floor && `it moved ${moved}, below its floor of ${floor}`,
    num(floor) && num(previous['floor']) && floor < previous['floor'] && `its floor fell from ${previous['floor']} to ${floor}: the floor only rises`,
    num(moved) && num(total) && untagged > 0 && `it moved ${moved} of ${total}, with ${untagged} without a tagged reason ("unmoved": { "<control>": "[gap] why" })`,
    plantFault(r, ['unhooked-control']),
    resetFault(r, proof),
    displayFault(r, proof),
  );
}

/** C: every surface follows every patch load (KWB-374). */
function follows(r: Obj, proof: Proof): string | null {
  const sources = isObj(r['sources']) ? r['sources'] : {};
  const absent = proof.sources.filter((s) => !isObj(sources[s]));
  const stale = Object.entries(sources).flatMap(([s, surfaces]) => {
    const rows = isObj(surfaces) ? Object.entries(surfaces) : [];
    if (!rows.length) return [`${s}: no surface compared`];
    const off = rows.filter(([, v]) => v !== 'same').map(([k]) => k);
    return off.length ? [`${s}: ${off.join(', ')}`] : [];
  });
  return first(
    r['compare'] !== 'resolved' && 'it compares pixels: a fresh render repaints everything, so compare resolved states, never the pixels alone ("compare": "resolved")',
    r['fresh_process'] !== true && 'each render did not run in a fresh process ("fresh_process": true)',
    absent.length > 0 && `it has no load from ${listed(absent)}`,
    stale.length > 0 && `after a load, a surface differs from a fresh open on that patch: ${stale.join('; ')}`,
    plantFault(r, ['unfollowed']),
    entriesFault(r, proof),
    picturesFault(r, proof),
  );
}

/** D: voice modes by the firmware's law, per patch (KWB-375). */
function voices(r: Obj): string | null {
  const modes = isObj(r['modes']) ? Object.entries(r['modes']).map(([m, v]) => [m, isObj(v) ? v : {}] as const) : [];
  const failing = modes.flatMap(([m, v]) => {
    const bad = strings(v['failing']) ?? ['(not listed)'];
    return bad.length ? [`${m}: ${bad.length} patch${bad.length > 1 ? 'es' : ''} (${bad.slice(0, 5).join(', ')})`] : [];
  });
  return first(
    !(typeof r['law'] === 'string' && /\[[A-Z]/.test(r['law'])) && 'its "law" carries no source tag ([FW ...], [MAN ...], [SPEC ...]): a voice mode is read from the firmware or the spec',
    !(num(r['patches']) && r['patches'] > 0) && 'it played no patch ("patches")',
    !modes.length && 'it measured no voice mode ("modes": mono, legato, poly)',
    failing.length > 0 && `a patch breaks its mode's law: ${failing.join('; ')}`,
    plantFault(r, ['wrong-mode']),
  );
}

/** E: a full-window layer takes the window at 16:9 and gives the panel's size back (KWB-379). */
function layers(r: Obj, proof: Proof): string | null {
  return first(layersFault(r, proof.layers), isObj(r['layers']) && Object.keys(r['layers']).length > 0 && plantFault(r, ['shape-not-applied', 'size-not-restored', 'no-way-back']));
}

/** F: every clickable element of the launched app is pressed through the window's peer and its resolved state read (KWB-424, KWB-425). */
function acts(r: Obj, proof: Proof, previous: Obj): string | null {
  const rows = isObj(r['elements']) ? r['elements'] : {};
  const absent = proof.kinds.filter((k) => !isObj(rows[k]));
  const [acted, total, floor] = [r['acted'], r['total'], r['floor']];
  const reasons = isObj(r['unacted']) ? Object.values(r['unacted']).filter((v) => typeof v === 'string' && TAGGED.test(v)).length : 0;
  const sum = (key: string): number => Object.values(rows).reduce<number>((n, v) => n + (isObj(v) && num(v[key]) ? v[key] : 0), 0);
  const unlisted = proof.kinds.filter((k) => isObj(rows[k]) && num(rows[k]['acted']) && num(rows[k]['total']) && rows[k]['acted'] < rows[k]['total']);
  const choice = isObj(rows['choice']) ? rows['choice'] : null;
  return first(
    r['through'] !== 'peer' && 'it did not press each element through the window\'s peer at its own place ("through": "peer"): a call into the component proves the harness, not the click the user makes',
    r['measure'] !== 'resolved' && 'it did not read the resolved state change after each press ("measure": "resolved"): a tab is selected, a list open, a pad on, a layer shown, read from the app',
    absent.length > 0 && `it pressed no ${listed(absent)} ("elements": { "<kind>": { "acted", "total" } }; the kinds are ${listed(proof.kinds)})`,
    (!num(acted) || !num(total) || !num(floor)) && 'it holds no "acted", "total" and "floor"',
    num(acted) && num(total) && (acted !== sum('acted') || total !== sum('total')) && `its "acted" ${String(acted)} of ${String(total)} is not the sum of its elements (${sum('acted')} of ${sum('total')})`,
    num(acted) && num(floor) && acted < floor && `it acted ${acted}, below its floor of ${floor}`,
    num(floor) && num(previous['floor']) && floor < previous['floor'] && `its floor fell from ${previous['floor']} to ${floor}: the floor only rises`,
    num(acted) && num(total) && total - acted - reasons > 0 && `it acted ${acted} of ${total}, with ${total - acted - reasons} without a tagged reason ("unacted": { "<element>": "[gap] why" }) among ${listed(unlisted)}`,
    choice !== null && proof.kinds.includes('choice') && (!num(choice['opened']) || choice['opened'] < Number(choice['acted'] ?? 0)) && 'a choice control was acted without its list read open ("elements.choice.opened"): a list menu is a component of the editor\'s window, the peer reaches it, and it shows every choice; never make a control step because a gate cannot reach its list',
    plantFault(r, ['tab-unhooked']),
  );
}

type Judge = (report: Obj, proof: Proof, previous: Obj) => string | null;
const JUDGES: Readonly<Record<ProofKind, Judge>> = { launched, controls, follows, voices, layers, acts, guard: (r) => guardFault(r), pacing: (r) => pacingFault(r) };

/** Why a proof's report does not let the step be ticked or land, or null. `previous` is the trunk's report, for a floor. */
export function proofFault(proof: Proof, report: unknown, key: string, previous?: unknown): string | null {
  if (!isObj(report)) return `${proof.report} is not JSON`;
  if (report['code'] !== key) return `${proof.report} measured code ${String(report['code']).slice(0, 8)}, but the code it proves is ${key.slice(0, 8)} now: run it again`;
  const why = JUDGES[proof.name](report, proof, isObj(previous) ? previous : {});
  if (why) return `${proof.report}: ${why}`;
  return report['verdict'] === 'pass' ? null : `${proof.report} says "${String(report['verdict'])}"`;
}
