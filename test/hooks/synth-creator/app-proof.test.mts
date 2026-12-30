// app-proof: a step that changed the app's code (sound or UI) is ticked, finished or landed only with fresh proofs of the app the
// user opens (KWB-372 to KWB-375, KWB-377). The hook's contract, then each proof's faults, judged directly.
import assert from 'node:assert/strict';
import { PASSING, proofFault, proofsOf } from '../../../packs/synth-creator/hooks/lib/app-proof-report.mts';
import type { Proof } from '../../../packs/synth-creator/hooks/lib/app-proof-report.mts';
import { uiGlobs } from '../../../packs/base/hooks/lib/layout.mts';
import { bash } from '../../fixtures/installs.mts';
import { join, put, spawnSync, test } from '../../kit-cli.mts';
import type { Spawned } from '../../kit-cli.mts';
import { git } from '../../../packs/base/hooks/lib/selftest.mts';
import { fixture, holdsTheContract, installedWorktreeCase } from '../hook-rig.mts';
import type { Checkouts } from '../hook-rig.mts';

holdsTheContract({
  hook: 'app-proof.mjs',
  dir: () => fixture('synth-creator'),
  same: (project) => ({ payload: { hook_event_name: 'PreToolUse', ...bash('git status', project) }, status: 0 }),
  worktree: (checkouts: Checkouts) => installedWorktreeCase(checkouts, 'app-proof.mjs'),
});

const FOLDERS = { audio: { path: 'src/audio' }, engines: { path: 'src/engines' }, dsp: { path: 'src/dsp' }, params: { path: 'src/params' },
  app: { path: 'src/app' }, model: { path: 'src/model' }, data: { path: 'data' }, panel: { path: 'panel' }, docs: { path: 'docs' } };
const LAYOUT = { folders: FOLDERS, concepts: {} };
const proofsFor = (layout: typeof LAYOUT): Proof[] => proofsOf(layout, uiGlobs(layout));
const proof = (name: string): Proof => {
  const p = proofsOf(LAYOUT).find((x) => x.name === name);
  assert.ok(p, `no ${name} proof`);
  return p;
};
const fault = (name: string, report: Record<string, unknown>, previous?: unknown): string => proofFault(proof(name), { code: 'k', verdict: 'pass', ...report }, 'k', previous) ?? '';
const without = (o: Record<string, unknown>, key: string): Record<string, unknown> => Object.fromEntries(Object.entries(o).filter(([k]) => k !== key));

test('app-proof: the proofs default to the folders that make sound and UI; a project names its own or turns one off', () => {
  assert.deepEqual(proofsOf(LAYOUT).map((p) => p.name), ['launched', 'controls', 'follows', 'voices', 'layers', 'guard']);
  // KWB-626: every proof and every part of one is owed unless the layout turns it off; pacing applies only where the firmware runs
  assert.ok(proof('follows').entries && proof('follows').pictures && proof('controls').reset && proof('controls').display, 'the parts are owed by default');
  assert.ok(proof('launched').code.includes('src/audio/**') && proof('launched').code.includes('src/app/**') && proof('launched').code.includes('data/**'));
  assert.ok(!proof('launched').code.includes('docs/**'), 'docs make no sound');
  // the display part is owed by default (KWB-626), and it reads what is drawn, so the drawing folders owe controls too (KWB-578)
  assert.deepEqual(proof('controls').code, ['src/audio/**', 'src/engines/**', 'src/dsp/**', 'src/params/**', 'src/app/**', 'panel/**']);
  assert.deepEqual(proofsOf({ ...LAYOUT, appProof: { controls: { display: false } } }).find((p) => p.name === 'controls')?.code, ['src/audio/**', 'src/engines/**', 'src/dsp/**', 'src/params/**']);
  assert.equal(proof('follows').report, 'build/evidence/app/follows.json');
  assert.deepEqual(proofsFor(LAYOUT).map((p) => p.name), ['launched', 'controls', 'follows', 'voices', 'layers', 'acts', 'guard'].filter((n) => n !== 'acts' || uiGlobs(LAYOUT).length > 0));
  const own = proofsOf({ ...LAYOUT, appProof: { voices: false, follows: { code: ['src/ui/**'], sources: ['ui', 'program-change'] } } });
  assert.deepEqual(own.map((p) => p.name), ['launched', 'controls', 'follows', 'layers', 'guard']);
  assert.deepEqual(own.find((p) => p.name === 'follows')?.code, ['src/ui/**']);
  assert.deepEqual(proofsOf({ folders: { docs: { path: 'docs' } }, concepts: {} }), [], 'a project with no app folders has nothing to prove');
});

test('app-proof (KWB-391): the editor folders are found by what they are, so a change there owes launched, follows and layers', () => {
  const owes = (layout: object, name: string, file: string): boolean => proofsFor({ concepts: {}, ...layout } as typeof LAYOUT).find((p) => p.name === name)?.code.some((g) => file.startsWith(g.replace('**', ''))) ?? false;
  const ui = { folders: { ...FOLDERS, ui: { path: 'src/ui' } } };
  for (const name of ['launched', 'follows', 'layers', 'acts']) assert.ok(owes(ui, name, 'src/ui/Main.cpp'), `a change in the folder "ui" owes ${name}`);
  assert.ok(owes(ui, 'controls', 'src/ui/Main.cpp'), 'the editor draws the values and rings, so it owes the controls display (KWB-578, KWB-626)');
  assert.ok(!owes(ui, 'voices', 'src/ui/Main.cpp'), 'the editor changes no voice');
  const marked = { folders: { ...FOLDERS, shell: { path: 'src/shell' } }, concepts: { painter: ['shell'] } };
  const kinded = { folders: { ...FOLDERS, shell: { path: 'src/shell' } }, concepts: {}, kinds: { editor: { in: 'shell', concepts: ['ui', 'tests'] } } };
  const looked = { folders: FOLDERS, looks: [{ name: 'home', reference: 'r.png', code: ['src/faces/**'] }] };
  for (const [what, layout, file] of [['a concept painter', marked, 'src/shell/A.cpp'], ['a kind with a ui concept', kinded, 'src/shell/A.cpp'], ['a look\'s code glob', looked, 'src/faces/A.cpp']] as const)
    for (const name of ['launched', 'follows', 'layers']) assert.ok(owes(layout, name, file), `${what} owes ${name}`);
  assert.ok(!owes({ folders: { ...FOLDERS, shell: { path: 'src/shell' } } }, 'follows', 'src/shell/A.cpp'), 'a folder nothing marks as the editor owes nothing');
});

test('app-proof: a stale key, a failing verdict or no report object refuses every proof', () => {
  for (const name of ['launched', 'controls', 'follows', 'voices', 'layers']) {
    assert.match(proofFault(proof(name), null, 'k') ?? '', /not JSON/);
    assert.match(proofFault(proof(name), { code: 'old', verdict: 'pass' }, 'k') ?? '', /measured code old.*run it again/);
  }
});

// A: the processor as the standalone holder makes it, the user's stored state, no environment; a key and a MIDI note sound
const LAUNCHED = { ...PASSING['launched'] };
test('app-proof launched (KWB-372): the app as the Dock opens it sounds, its keys reach the window, its plist holds every usage', () => {
  assert.equal(fault('launched', LAUNCHED), '');
  assert.match(fault('launched', { ...LAUNCHED, holder: 'harness' }), /as the standalone holder makes it/);
  assert.match(fault('launched', { ...LAUNCHED, env: ['VSYNTH_FIRMWARE'] }), /environment variables: VSYNTH_FIRMWARE/);
  assert.match(fault('launched', { ...LAUNCHED, state: 'fresh' }), /stored state/);
  assert.match(fault('launched', { ...LAUNCHED, content: 'none' }), /factory content/);
  assert.match(fault('launched', { ...LAUNCHED, midi: { level_dbfs: -120 } }), /MIDI note .*-120.*floor of -60/);
  assert.match(fault('launched', without(LAUNCHED, 'midi')), /MIDI note/);
  assert.match(fault('launched', { ...LAUNCHED, key: { ...(LAUNCHED['key'] as object), target: 'editor' } }), /top-level window/);
  assert.match(fault('launched', { ...LAUNCHED, key: { ...(LAUNCHED['key'] as object), focus: 'editor' } }), /nothing focused/);
  assert.match(fault('launched', { ...LAUNCHED, plist: { needs: ['NSBluetoothAlwaysUsageDescription'], missing: ['NSBluetoothAlwaysUsageDescription'] } }), /Info.plist lacks NSBluetoothAlwaysUsageDescription/);
  assert.match(fault('launched', without(LAUNCHED, 'plist')), /Info.plist/);
  assert.match(fault('launched', { ...LAUNCHED, plants: { 'no-content': 'red' } }), /not seen red on "listener-on-editor", "plist-key-missing"/);
});

// B: one control of each template on a loaded factory patch, through the real input, changes the audio; the count only rises
const CONTROLS = { ...PASSING['controls'] };
test('app-proof controls (KWB-373): audio, not calls; every template; held notes follow a live control; a rising floor; tagged reasons', () => {
  assert.equal(fault('controls', CONTROLS), '');
  assert.match(fault('controls', { ...CONTROLS, measure: 'calls' }), /counts calls/);
  assert.match(fault('controls', { ...CONTROLS, through: 'parameter' }), /real input path/);
  assert.match(fault('controls', without(CONTROLS, 'patch')), /loaded factory patch/);
  assert.match(fault('controls', { ...CONTROLS, templates: {} }), /no control template/);
  assert.match(fault('controls', { ...CONTROLS, templates: { knob: { fresh: false } } }), /fresh note's audio did not change.*knob/);
  assert.match(fault('controls', { ...CONTROLS, templates: { knob: { fresh: true, live: true, held: false } } }), /held note did not follow.*knob/);
  assert.match(fault('controls', { ...CONTROLS, moved: 15, floor: 15, unmoved: {} }), /moved 15 of 111.*96 without a tagged reason/);
  assert.match(fault('controls', { ...CONTROLS, unmoved: { 'tone 2 cutoff': 'later' } }), /without a tagged reason/);
  assert.match(fault('controls', { ...CONTROLS, moved: 100 }), /moved 100, below its floor of 110/);
  assert.match(fault('controls', CONTROLS, { floor: 111 }), /floor fell from 111 to 110/);
  assert.equal(fault('controls', CONTROLS, { floor: 90 }), '', 'a floor that rose');
  assert.match(fault('controls', { ...CONTROLS, plants: {} }), /not seen red on "unhooked-control"/);
});

// C: after a load from each source, every surface's resolved state equals a fresh open on that patch, each in a fresh process
const SAME = { screen: 'same', lamps: 'same', 'edit-layer': 'same' };
const FOLLOWS = { ...PASSING['follows'] };
const SOURCES = FOLLOWS['sources'] as Record<string, unknown>;
test('app-proof follows (KWB-374): resolved states, fresh processes, every load source, every surface the same as a fresh open', () => {
  assert.equal(fault('follows', FOLLOWS), '');
  assert.match(fault('follows', { ...FOLLOWS, compare: 'pixels' }), /resolved states, never the pixels/);
  assert.match(fault('follows', { ...FOLLOWS, fresh_process: false }), /fresh process/);
  assert.match(fault('follows', { ...FOLLOWS, sources: { ui: SAME } }), /no load from "program-change", "state"/);
  assert.match(fault('follows', { ...FOLLOWS, sources: { ...SOURCES, state: { ...SAME, 'edit-layer': 'stale' } } }), /state: edit-layer/);
  assert.match(fault('follows', { ...FOLLOWS, sources: { ...SOURCES, ui: {} } }), /ui: no surface/);
  assert.match(fault('follows', { ...FOLLOWS, plants: {} }), /not seen red on "unfollowed"/);
});

// D: each patch's voice mode played against the law the firmware or the spec gives
const VOICES = { ...PASSING['voices'] };
test('app-proof voices (KWB-375): every patch plays its mode by the cited law', () => {
  assert.equal(fault('voices', VOICES), '');
  assert.match(fault('voices', { ...VOICES, law: 'mono plays one key' }), /source tag/);
  assert.match(fault('voices', { ...VOICES, modes: { ...(VOICES['modes'] as object), legato: { patches: 32, failing: ['A11 tone 2'] } } }), /legato: 1 patch.*A11 tone 2/);
  assert.match(fault('voices', { ...VOICES, modes: {} }), /no voice mode/);
  assert.match(fault('voices', { ...VOICES, patches: 0 }), /no patch/);
  assert.match(fault('voices', { ...VOICES, plants: {} }), /not seen red on "wrong-mode"/);
});

// E: a full-window layer (EDIT, SETTINGS) takes the window at 16:9, aspect locked, and gives the panel's size and limits back
const LAYERS = { ...PASSING['layers'] };
type Row = Record<string, unknown>;
const layer = (name: string, change: Row): Record<string, unknown> => ({ ...LAYERS, layers: { ...(LAYERS['layers'] as object), [name]: { ...((LAYERS['layers'] as Row)[name] as object), ...change } } });
const PANEL = { w: 1280, h: 400, min: { w: 640, h: 200 }, max: { w: 2560, h: 800 } };
test('app-proof layers (KWB-379): a layer opens at an exact locked 16:9, as wide as the panel unless the display or the layer limits it, and closes to the panel size and limits', () => {
  assert.equal(fault('layers', LAYERS), '');
  assert.match(fault('layers', layer('edit', { open: { w: 1280, h: 400, aspect_locked: true } })), /edit: opened at 1280 x 400.*exact 16:9/);
  assert.match(fault('layers', layer('edit', { open: { w: 1280, h: 722, aspect_locked: true } })), /edit: .*exact 16:9/);
  assert.equal(fault('layers', layer('edit', { open: { w: 1280, h: 721, aspect_locked: true } })), '', 'one pixel is allowed');
  assert.match(fault('layers', layer('settings', { open: { w: 1280, h: 720, aspect_locked: false } })), /settings: .*aspect.*locked/);
  assert.match(fault('layers', layer('edit', { open: { w: 1000, h: 563, aspect_locked: true } })), /edit: opened 1000 wide, but 1280 was due/);
  const tall = { display: { w: 1920, h: 700 }, before: { ...PANEL, w: 1600 }, after: { ...PANEL, w: 1600 } };
  assert.match(fault('layers', layer('edit', { ...tall, open: { w: 1600, h: 900, aspect_locked: true } })), /edit: opened 1600 wide, but 1244 was due/);
  assert.equal(fault('layers', layer('edit', { ...tall, open: { w: 1244, h: 700, aspect_locked: true } })), '', 'the display holds less than the panel was wide');
  const limited = { limits: { min: { w: 1100 } } };
  assert.equal(fault('layers', layer('edit', { ...limited, before: { ...PANEL, w: 900 }, after: { ...PANEL, w: 900 }, open: { w: 1100, h: 619, aspect_locked: true } })), '', 'clamped to the layer\'s own minimum');
  assert.match(fault('layers', layer('edit', { after: { ...PANEL, w: 1200, h: 675 } })), /edit: closed at 1200 x 675, not the panel's 1280 x 400/);
  assert.match(fault('layers', layer('edit', { after: { ...PANEL, min: { w: 1280, h: 720 } } })), /edit: .*resize limits/);
  assert.match(fault('layers', layer('edit', { before: { w: 1280 } })), /edit: .*"before"/);
  assert.match(fault('layers', layer('settings', { return: undefined })), /settings: it has no way back by its own control/);
  assert.match(fault('layers', layer('settings', { return: { control: 'SOUND tab', through: 'call' } })), /settings: it has no way back.*never by a call/);
  assert.match(fault('layers', { ...LAYERS, plants: { 'shape-not-applied': 'red', 'size-not-restored': 'red' } }), /not seen red on "no-way-back"/);
  assert.match(fault('layers', { ...LAYERS, layers: {} }), /no layer/);
  assert.match(fault('layers', without(LAYERS, 'layers')), /no layer/);
  assert.match(fault('layers', { ...LAYERS, layers: { edit: (LAYERS['layers'] as Row)['edit'] } }), /no "settings" layer/);
  assert.match(fault('layers', { ...LAYERS, plants: { 'shape-not-applied': 'red' } }), /not seen red on "size-not-restored", "no-way-back"/);
  assert.equal(fault('layers', { ...LAYERS, layers: {}, none: '[deferred] the edit layer is built at W12E' }), '', 'a synth with no layer yet says so, tagged');
  assert.match(fault('layers', { ...LAYERS, layers: {}, none: 'not built' }), /no layer/);
});

// F: every clickable element of the launched app pressed through the peer; acted N of M, a floor that only rises (KWB-424, KWB-425)
const ACTS = { ...PASSING['acts'] };
const actsProof = (): Proof => { const p = proofsFor({ ...LAYOUT, folders: { ...FOLDERS, ui: { path: 'src/ui' } } } as typeof LAYOUT).find((x) => x.name === 'acts'); assert.ok(p, 'no acts proof'); return p; };
const actsFault = (report: Record<string, unknown>, previous?: unknown): string => proofFault(actsProof(), { code: 'k', verdict: 'pass', ...report }, 'k', previous) ?? '';
const elements = ACTS['elements'] as Row;
test('app-proof acts (KWB-424, KWB-425): every tab, list, pad, button and layer pressed through the peer; a rising floor; tagged reasons; a list read open', () => {
  assert.equal(actsFault(ACTS), '');
  assert.match(actsFault({ ...ACTS, through: 'call' }), /through the window's peer/);
  assert.match(actsFault({ ...ACTS, measure: 'calls' }), /resolved state/);
  assert.match(actsFault({ ...ACTS, elements: without(elements, 'pad') }), /pressed no "pad"/);
  assert.match(actsFault({ ...ACTS, elements: { ...elements, tab: { acted: 5, total: 12 } } }), /not the sum of its elements/);
  assert.match(actsFault({ ...ACTS, elements: { ...elements, tab: { acted: 5, total: 12 } }, acted: 33, total: 41, floor: 33 }), /acted 33 of 41, with 7 without a tagged reason.*"tab"/);
  assert.match(actsFault({ ...ACTS, acted: 40, floor: 41 }), /below its floor of 41/);
  assert.match(actsFault(ACTS, { floor: 41 }), /floor fell from 41 to 40/);
  assert.equal(actsFault(ACTS, { floor: 30 }), '', 'a floor that rose');
  assert.match(actsFault({ ...ACTS, unacted: { 'rack button': 'later' } }), /without a tagged reason/);
  assert.match(actsFault({ ...ACTS, elements: { ...elements, choice: { acted: 9, total: 9 } } }), /list read open.*never make a control step/);
  assert.match(actsFault({ ...ACTS, plants: {} }), /not seen red on "tab-unhooked"/);
  assert.equal(proofsFor({ ...LAYOUT, folders: { ...FOLDERS, ui: { path: 'src/ui' } }, appProof: { acts: false } } as typeof LAYOUT).some((p) => p.name === 'acts'), false, 'a layout turns it off');
});

// KWB-426: the headline feature, named by the layout, audible in the launched app on the app's own transport
test('app-proof launched feature (KWB-426): the layout\'s headline feature must be heard in the launched app, on its own transport, with its plant red', () => {
  const layout = { ...LAYOUT, appProof: { launched: { feature: 'chop' } } };
  const p = proofsFor(layout).find((x) => x.name === 'launched');
  assert.ok(p);
  assert.equal(p.feature, 'chop');
  const feature = { name: 'chop', transport: 'own', delta_db: 9, floor_db: 3 };
  const judge = (report: Record<string, unknown>): string => proofFault(p, { code: 'k', verdict: 'pass', ...LAUNCHED, ...report }, 'k') ?? '';
  assert.match(judge({}), /headline feature "chop".*not measured/);
  assert.match(judge({ feature: { ...feature, name: 'stutter' } }), /headline feature "chop"/);
  assert.match(judge({ feature: { ...feature, transport: 'harness' } }), /transport the harness drove/);
  assert.match(judge({ feature: { ...feature, delta_db: 0.2 } }), /changed the launched app's audio by 0.2 dB against a floor of 3/);
  assert.match(judge({ feature }), /not seen red on "feature-off"/);
  assert.equal(judge({ feature, plants: { ...(LAUNCHED['plants'] as object), 'feature-off': 'red' } }), '');
  assert.equal(proofFault(proof('launched'), { code: 'k', verdict: 'pass', ...LAUNCHED }, 'k'), null, 'a layout that names no feature owes none');
});

// KWB-408: printKey is one function shared with look-gate (lib/print-key.mts); app-proof passes how it finds a proof and its own
// missing line. Run as the hook is run by hand, in an installed project: the key moves when the proof's code does, and only then.
test('app-proof --key prints a proof\'s working key, which moves with its code alone; an unknown name exits 1 naming the five', () => {
  const dir = fixture('synth-creator');
  put(join(dir, 'src/audio/Voice.cpp'), 'v1\n');
  put(join(dir, 'docs/notes.md'), 'n1\n');
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'base');
  const ask = (name: string): Spawned =>
    spawnSync(process.execPath, [join(dir, '.claude/hooks/app-proof.mjs'), '--key', name], { cwd: dir, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
  const first = ask('controls');
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout.trim(), /^[0-9a-f]{16}$/);
  put(join(dir, 'docs/notes.md'), 'n2\n');
  assert.equal(ask('controls').stdout, first.stdout, 'docs are no proof\'s code');
  put(join(dir, 'src/audio/Voice.cpp'), 'v2\n');
  assert.notEqual(ask('controls').stdout, first.stdout, 'the audio is the controls proof\'s code');
  const none = ask('nosuch');
  assert.equal(none.status, 1);
  assert.match(none.stderr, /app-proof: no proof named "nosuch" \(launched, controls, follows, voices, layers/);
});

// KF-49: the output guard's proof is owed unless the layout turns it off (KWB-626), and each fault of its report is named.
test('app-proof guard (KF-49): owed by default, off only by the layout, and each fault of its report is judged', () => {
  assert.ok(proofsOf(LAYOUT).some((p) => p.name === 'guard'), 'a project that says nothing owes the guard proof (KWB-626)');
  assert.ok(!proofsOf({ ...LAYOUT, appProof: { guard: false } }).some((p) => p.name === 'guard'));
  const asked = proofsOf({ ...LAYOUT, appProof: { guard: true } }).find((p) => p.name === 'guard');
  assert.deepEqual(asked?.code, ['src/audio/**', 'src/dsp/**', 'src/app/**']);
  assert.equal(asked?.report, 'build/evidence/app/guard.json');
  const guard = asked as Proof;
  const judge = (change: Record<string, unknown>): string => proofFault(guard, { code: 'k', ...PASSING['guard'], ...change }, 'k') ?? '';
  const trips = PASSING['guard']?.['trips'] as Record<string, object>;
  assert.equal(judge({}), '');
  assert.match(judge({ limits: {} }), /states no limits/);
  assert.match(judge({ legal: { peak_dbfs: 7, rms_dbfs: -14 } }), /loudest legal peak/);
  assert.match(judge({ legal: { peak_dbfs: -6, rms_dbfs: -1 } }), /loudest legal level/);
  assert.match(judge({ trips: { ...trips, nan: { ...trips['nan'], muted: false } } }), /nan trip did not mute/);
  assert.match(judge({ trips: { ...trips, runaway: { ...trips['runaway'], fade_ms: 0 } } }), /runaway trip faded in 0 ms/);
  assert.match(judge({ trips: { ...trips, runaway: { ...trips['runaway'], fade_ms: 400 } } }), /faded in 400 ms/);
  assert.match(judge({ trips: { ...trips, nan: { ...trips['nan'], logged: false } } }), /nan trip was not logged/);
  assert.match(judge({ trips: { ...trips, nan: { ...trips['nan'], banner: false } } }), /no banner/);
  assert.match(judge({ trips: { ...trips, nan: { ...trips['nan'], audio_thread_clean: false } } }), /on the audio thread/);
  assert.match(judge({ legal_sound: { tripped: true, bit_exact: true } }), /loudest legal sound tripped/);
  assert.match(judge({ legal_sound: { tripped: false, bit_exact: false } }), /changed by the guard/);
  assert.match(judge({ reset: { through: 'call', reopened: true } }), /through the window's peer/);
  assert.match(judge({ reset: { through: 'peer', reopened: false } }), /did not come back/);
  for (const p of ['nan-injected', 'runaway-noise', 'loud-legal-trips']) {
    const seen = { ...(PASSING['guard']?.['plants'] as object), [p]: 'green' };
    assert.match(judge({ plants: seen }), new RegExp(`not seen red on "${p}"`));
  }
});

// KWB-578, KWB-579: opt-in; what a control shows comes from its display law, and a centred ring starts at its zero
test('app-proof controls display (KWB-578, KWB-579): owed by default (KWB-626); no raw value, a centred ring from its zero, both plants red', () => {
  const asked = { ...LAYOUT, appProof: { controls: { display: true } } };
  const on = proofsOf(asked, uiGlobs(asked)).find((p) => p.name === 'controls');
  assert.ok(on);
  assert.ok(on.code.includes('src/audio/**') && on.code.includes('src/app/**') && on.code.includes('panel/**'), 'a change to how a ring or a value is drawn owes the proof again');
  const judged = (p: Proof, change: Record<string, unknown>): string => proofFault(p, { ...CONTROLS, code: 'k', ...change }, 'k') ?? '';
  const display = { raw_shown: 0, centred_ring: 'zero', mod_ring: 'live' };
  const plants = { 'unhooked-control': 'red', 'reset-to-bound-value': 'red', 'raw-value': 'red', 'ring-from-start': 'red', 'static-mod-ring': 'red' };
  const off = proofsOf({ ...LAYOUT, appProof: { controls: { display: false } } }).find((p) => p.name === 'controls');
  assert.ok(off);
  assert.equal(judged(off, { display: undefined }), '', 'a project that turns it off owes nothing of it');
  assert.match(judged(proof('controls'), { display: undefined }), /no "display".*layout owes it/, 'a project that says nothing owes it (KWB-626)');
  assert.match(judged(on, { display: undefined }), /no "display".*layout owes it/);
  assert.equal(judged(on, { display, plants }), '');
  assert.match(judged(on, { display: { ...display, raw_shown: 3 }, plants }), /3 .*raw stored number/);
  assert.match(judged(on, { display: { centred_ring: 'zero', mod_ring: 'live' }, plants }), /raw stored number/);
  assert.match(judged(on, { display: { ...display, centred_ring: 'start' }, plants }), /from its zero/);
  assert.match(judged(on, { display, plants: { ...plants, 'raw-value': 'green' } }), /not seen red on "raw-value"/);
  assert.match(judged(on, { display, plants: { ...plants, 'ring-from-start': 'green' } }), /not seen red on "ring-from-start"/);
  assert.equal(judged(on, { display: { ...display, centred_ring: 'none: [gap] no centred parameter' }, plants: { ...plants, 'ring-from-start': 'green' } }), '');
  // KWB-580: a modulated control shows the applied value on its own ring
  assert.match(judged(on, { display: { raw_shown: 0, centred_ring: 'zero' }, plants }), /applied value.*"display.mod_ring"/);
  assert.match(judged(on, { display: { ...display, mod_ring: 'static' }, plants }), /applied value.*"display.mod_ring"/);
  assert.match(judged(on, { display, plants: { ...plants, 'static-mod-ring': 'green' } }), /not seen red on "static-mod-ring"/);
  assert.equal(judged(on, { display: { ...display, mod_ring: 'none: [deferred] nothing modulates yet' }, plants: { ...plants, 'static-mod-ring': 'green' } }), '');
});
