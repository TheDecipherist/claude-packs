// app-proof: a step that changed the app's code (sound or UI) is ticked, finished or landed only with fresh proofs of the app the
// user opens (KWB-372 to KWB-375, KWB-377). The hook's contract, then each proof's faults, judged directly.
import assert from 'node:assert/strict';
import { PASSING, proofFault, proofsOf } from '../../../packs/synth-creator/hooks/lib/app-proof-report.mts';
import type { Proof } from '../../../packs/synth-creator/hooks/lib/app-proof-report.mts';
import { bash } from '../../fixtures/installs.mts';
import { test } from '../../kit-cli.mts';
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
const proof = (name: string): Proof => {
  const p = proofsOf(LAYOUT).find((x) => x.name === name);
  assert.ok(p, `no ${name} proof`);
  return p;
};
const fault = (name: string, report: Record<string, unknown>, previous?: unknown): string => proofFault(proof(name), { code: 'k', verdict: 'pass', ...report }, 'k', previous) ?? '';
const without = (o: Record<string, unknown>, key: string): Record<string, unknown> => Object.fromEntries(Object.entries(o).filter(([k]) => k !== key));

test('app-proof: the four proofs default to the folders that make sound and UI; a project names its own or turns one off', () => {
  assert.deepEqual(proofsOf(LAYOUT).map((p) => p.name), ['launched', 'controls', 'follows', 'voices']);
  assert.ok(proof('launched').code.includes('src/audio/**') && proof('launched').code.includes('src/app/**') && proof('launched').code.includes('data/**'));
  assert.ok(!proof('launched').code.includes('docs/**'), 'docs make no sound');
  assert.deepEqual(proof('controls').code, ['src/audio/**', 'src/engines/**', 'src/dsp/**', 'src/params/**']);
  assert.equal(proof('follows').report, 'build/evidence/app/follows.json');
  const own = proofsOf({ ...LAYOUT, appProof: { voices: false, follows: { code: ['src/ui/**'], sources: ['ui', 'program-change'] } } });
  assert.deepEqual(own.map((p) => p.name), ['launched', 'controls', 'follows']);
  assert.deepEqual(own.find((p) => p.name === 'follows')?.code, ['src/ui/**']);
  assert.deepEqual(proofsOf({ folders: { docs: { path: 'docs' } }, concepts: {} }), [], 'a project with no app folders has nothing to prove');
});

test('app-proof: a stale key, a failing verdict or no report object refuses every proof', () => {
  for (const name of ['launched', 'controls', 'follows', 'voices']) {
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
