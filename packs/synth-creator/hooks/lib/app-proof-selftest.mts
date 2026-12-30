// app-proof's selftest, kept apart so the hook stays small: a real repo with a trunk and branches that change the app's code.
// A tick in build.md, a step finish and a landing are refused with no proofs, a stale one, and one with each proof's planted
// fault (A: no Info.plist read; B: calls counted; C: a surface that kept the old patch; D: a mono patch that plays a chord; E: a layer that opens in the panel's window, or leaves it resized); they
// pass with fresh passing proofs; a branch that changed only docs, an edit that ticks nothing and a proof turned off pass (KWB-377).
import { join } from 'node:path';
import { PASSING } from './app-proof-report.mts';
import { toJson } from './json.mts';
import { commitFiles, git, put, runHook, scratchProject, snapshot, verdicts, writeOf, writtenSince } from './selftest.mts';

const FOLDERS = { audio: { path: 'src/audio' }, app: { path: 'src/app' }, ui: { path: 'src/ui' }, docs: { path: 'docs' } };
const STEPS = (mark: string): string => `## Steps\n- [${mark}] W3 the voices sound\n`;
const LAYERS = PASSING['layers'] ?? {};
const REPORT = (name: string): string => `build/evidence/app/${name}.json`;

export function selftest(hook: string): number {
  const layout = { folders: FOLDERS, commands: { step: 'python3 tools/step.py' } };
  const dir = scratchProject({ 'src/audio/Voice.cpp': 'v1\n', 'src/app/Editor.cpp': 'e1\n', 'src/ui/Panel.cpp': 'p1\n', 'docs/notes.md': 'n1\n', 'build.md': STEPS(' '),
    '.gitignore': '.claude/*\n!.claude/layout.json\n' }, layout);   // the runner's logs stay out of the branches
  const key = (name: string): string => runHook(hook, dir, null, ['--key', name]).stdout.trim();
  const prove = (name: string, change: Record<string, unknown> = {}): void => put(join(dir, REPORT(name)), toJson({ ...PASSING[name], code: key(name), ...change }));
  const tick = (): number | null => runHook(hook, dir, writeOf(join(dir, 'build.md'), STEPS('x'))).status;
  const finish = (): number | null => runHook(hook, dir, { tool_name: 'Bash', tool_input: { command: 'python3 tools/step.py finish W3 --proof "x"' }, cwd: dir }).status;
  const land = (branch: string): number | null => runHook(hook, dir, { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: `git merge --no-ff ${branch}` }, cwd: dir }).status;
  git(dir, 'init', '-q', '-b', 'main');
  commitFiles(dir, 'base', {});
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'main');

  git(dir, 'switch', '-q', '-c', 'work/docs');
  commitFiles(dir, 'docs only', { 'docs/notes.md': 'n2\n' });
  const docsTick = tick();
  git(dir, 'switch', '-q', '-c', 'work/voices', 'main');
  commitFiles(dir, 'the voices change', { 'src/audio/Voice.cpp': 'v2\n' });
  const [bareTick, bareFinish] = [tick(), finish()];
  const searched = runHook(hook, dir, { tool_name: 'Bash', tool_input: { command: `grep -rn "step ${'finish'}" docs` }, cwd: dir }).status;
  const untouched = runHook(hook, dir, writeOf(join(dir, 'build.md'), `${STEPS(' ')}\nnotes\n`)).status;
  prove('launched', { plist: { needs: ['NSBluetoothAlwaysUsageDescription'], missing: ['NSBluetoothAlwaysUsageDescription'] } });
  prove('controls', { measure: 'calls' });
  prove('voices', { modes: { mono: { patches: 16, failing: ['A11 tone 2: a chord'] } } });
  prove('guard'); // owed by default since KWB-626
  const planted = tick();
  prove('launched');
  const noPlist = tick();
  prove('controls');
  const calls = tick();
  prove('voices');
  const [provedTick, provedFinish] = [tick(), finish()];
  put(join(dir, 'src/audio/Voice.cpp'), 'v3\n');
  const stale = tick();
  for (const name of ['launched', 'controls', 'voices', 'guard']) prove(name);
  commitFiles(dir, 'the proofs for the code as it stands', {});
  const ui = runUi(dir, prove, tick);
  const acts = runActs(dir, prove, tick);
  git(dir, 'switch', '-q', 'main');
  const [landedProved, landedBare] = [land('work/voices'), land('work/ui-unproved')];
  put(join(dir, '.claude/layout.json'), toJson({ ...layout, appProof: { voices: false } }));
  git(dir, 'switch', '-q', '-c', 'work/voices-off', 'work/voices');
  put(join(dir, REPORT('voices')), '{}');
  const before = snapshot(dir);
  const off = tick();
  const wrote = writtenSince(dir, before).filter((f) => !f.startsWith('.claude/')).join(',');
  const guard = runGuard(dir, layout, prove, tick);
  const pacing = runPacing(dir, layout, prove, tick);
  const display = runDisplay(dir, layout, prove, tick);
  return verdicts('app-proof', [
    ['KWB-377: a branch that changed only docs ticks its step', docsTick, 0],
    ['KWB-377: a tick on a branch that changed audio code, with no proofs', bareTick, 2],
    ['KWB-377: the step tool finishing it, with no proofs', bareFinish, 2],
    ['an edit of build.md that ticks nothing', untouched, 0],
    ['KWB-573: the words inside a search are no step ending', searched, 0],
    ['KWB-375: a mono patch that plays a chord (with A and B planted too)', planted, 2],
    ['KWB-372: the launched app\'s plist lacks a usage description', noPlist, 2],
    ['KWB-373: controls counted by calls into the input', calls, 2],
    ['fresh passing proofs: the tick', provedTick, 0],
    ['fresh passing proofs: the finish', provedFinish, 0],
    ['KWB-377: a proof gone stale, the audio code changed after it', stale, 2],
    ['KWB-374: a UI branch whose edit layer kept the old patch', ui.stale, 2],
    ['KWB-374: a UI branch with no follows proof', ui.none, 2],
    ['KWB-379: a UI branch with no layers proof', ui.shaped, 2],
    ['KWB-379: a layer that opens in the panel\'s own window, which is not 16:9', ui.inPanel, 2],
    ['KWB-379: a layer that leaves the window resized after it closes', ui.resized, 2],
    ['a UI branch with its proofs', ui.proved, 0],
    ['KWB-424: a panel change with every proof but acts', acts.none, 2],
    ['KWB-424: an acts report whose tab plant was never seen red', acts.unplanted, 2],
    ['KWB-424: an acts report that pressed 5 of 12 tabs with no reason', acts.partial, 2],
    ['KWB-424: a panel change with its acts proof', acts.proved, 0],
    ['a landing whose branch carries fresh proofs', landedProved, 0],
    ['KWB-377: a landing whose branch changed UI code and carries no proof', landedBare, 2],
    ['a proof the layout turns off is not owed', off, 0],
    ['KF-49, KWB-626: an audio change in a project that turns the guard proof off owes none', guard.optedOut, 0],
    ['KWB-626: an audio change with no guard report, the layout silent (owed by default)', guard.none, 2],
    ['KF-49: a guard report whose loud legal sound tripped', guard.legalTrips, 2],
    ['KF-49: a guard report whose NaN plant was never seen red', guard.unplanted, 2],
    ['KF-49: a passing guard report', guard.proved, 0],
    ['KWB-531: an audio change in a project that has not asked for the pacing proof owes none', pacing.optedOut, 0],
    ['KWB-531: a project whose layout says the firmware runs in it owes the pacing proof unasked', pacing.firmware, 2],
    ['KWB-531: an audio change with the pacing proof asked for and no report', pacing.none, 2],
    ['KWB-531: a pacing report whose flood plant was never seen red', pacing.unplanted, 2],
    ['KWB-531: a pacing report counted in process calls, not time', pacing.calls, 2],
    ['KWB-531: a passing pacing report', pacing.proved, 0],
    ['KWB-579, KWB-626: an audio change in a project that turns the display proof off owes none of it', display.optedOut, 0],
    ['KWB-626: the layout silent, so the display is owed, and the controls report says nothing of it', display.none, 2],
    ['KWB-579: a control that shows its raw stored number', display.raw, 2],
    ['KWB-579: the raw-value plant never seen red', display.rawUnplanted, 2],
    ['KWB-578: a centred ring lit from the sweep\'s start', display.ring, 2],
    ['KWB-578: the ring-from-start plant never seen red', display.ringUnplanted, 2],
    ['KWB-580: a modulation ring that never moves', display.mod, 2],
    ['KWB-580: the static-mod-ring plant never seen red', display.modUnplanted, 2],
    ['KWB-578, KWB-579: a passing display report', display.proved, 0],
    ['a judge writes no file (the write trap)', wrote, ''],
  ]);
}

type Prove = (name: string, change?: Record<string, unknown>) => void;
/** C on its own branch: the edit layer drawn from the old patch after a program change, then no proof, then every proof. */
function runUi(dir: string, prove: Prove, tick: () => number | null): { stale: number | null; none: number | null; shaped: number | null; inPanel: number | null; resized: number | null; proved: number | null } {
  git(dir, 'switch', '-q', '-c', 'work/ui-unproved', 'main');
  commitFiles(dir, 'the editor change', { 'src/app/Editor.cpp': 'e2\n' });
  git(dir, 'switch', '-q', '-c', 'work/ui');
  const none = tick();
  prove('launched');
  prove('guard');
  prove('controls'); // the editor draws the values and rings: the display part is owed by default (KWB-578, KWB-626)
  prove('follows', { sources: { ...(PASSING['follows']?.['sources'] as object), 'program-change': { screen: 'same', lamps: 'same', 'edit-layer': 'old patch' } } });
  const stale = tick();
  prove('follows');
  const shaped = tick();
  const edit = (LAYERS['layers'] as Record<string, object>)['edit'] ?? {};
  prove('layers', { layers: { edit: { ...edit, open: { w: 1280, h: 400, aspect_locked: true } }, settings: edit } });
  const inPanel = tick();
  prove('layers', { layers: { edit: { ...edit, after: { w: 1280, h: 720 } }, settings: edit } });
  const resized = tick();
  prove('layers');
  const proved = tick();
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'the ui proofs');
  return { stale, none, shaped, inPanel, resized, proved };
}

/** F on its own branch (KWB-424): the panel's code changed; every proof but acts, then acts with a plant unseen, a partial press, and a passing report. */
function runActs(dir: string, prove: Prove, tick: () => number | null): { none: number | null; unplanted: number | null; partial: number | null; proved: number | null } {
  git(dir, 'switch', '-q', '-c', 'work/acts', 'main');
  commitFiles(dir, 'the panel change', { 'src/ui/Panel.cpp': 'p2\n' });
  for (const name of ['launched', 'follows', 'layers', 'controls']) prove(name);
  const none = tick();
  const tabs = (PASSING['acts']?.['elements'] as Record<string, object>)['tab'] ?? {};
  prove('acts', { plants: {} });
  const unplanted = tick();
  prove('acts', { elements: { ...(PASSING['acts']?.['elements'] as object), tab: { ...tabs, acted: 5 } } });
  const partial = tick();
  prove('acts');
  const proved = tick();
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'the acts proofs');
  return { none, unplanted, partial, proved };
}

/** G on its own branch (KF-49): owed by default (KWB-626); an audio change owes a guard report that holds each trip, the legal sound and its plants. */
function runGuard(dir: string, layout: object, prove: Prove, tick: () => number | null): { optedOut: number | null; none: number | null; legalTrips: number | null; unplanted: number | null; proved: number | null } {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'what the branch before left');
  git(dir, 'switch', '-q', '-c', 'work/guard', 'main');
  commitFiles(dir, 'the output stage change', { 'src/audio/Voice.cpp': 'v9\n' });
  const only = { launched: false, controls: false, follows: false, voices: false, layers: false, acts: false };
  put(join(dir, '.claude/layout.json'), toJson({ ...layout, appProof: { ...only, guard: false } }));
  const optedOut = tick();
  put(join(dir, '.claude/layout.json'), toJson({ ...layout, appProof: only }));
  const none = tick();
  prove('guard', { legal_sound: { tripped: true, bit_exact: true } });
  const legalTrips = tick();
  prove('guard', { plants: { ...(PASSING['guard']?.['plants'] as object), 'nan-injected': 'green' } });
  const unplanted = tick();
  prove('guard');
  const proved = tick();
  return { optedOut, none, legalTrips, unplanted, proved };
}

/** P on its own branch (KWB-531): opt-in; once asked for, a change to the edit path owes a pacing report: the panel's input path read, a pacer in
 *  time that drops the values between, a held note through fast drags at a small host block, and the flood plant seen red. */
function runPacing(dir: string, layout: object, prove: Prove, tick: () => number | null): { optedOut: number | null; firmware: number | null; none: number | null; unplanted: number | null; calls: number | null; proved: number | null } {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'what the branch before left');
  git(dir, 'switch', '-q', '-c', 'work/pacing', 'main');
  commitFiles(dir, 'the edit path change', { 'src/audio/Voice.cpp': 'v10\n' });
  const only = { launched: false, controls: false, follows: false, voices: false, layers: false, acts: false, guard: false };
  put(join(dir, '.claude/layout.json'), toJson({ ...layout, appProof: only }));
  const optedOut = tick();
  put(join(dir, '.claude/layout.json'), toJson({ ...layout, appProof: only, guards: { instrument: { kind: 'reproduction', engine: 'firmware' } } }));
  const firmware = tick();
  put(join(dir, '.claude/layout.json'), toJson({ ...layout, appProof: { ...only, pacing: true } }));
  const none = tick();
  prove('pacing', { plants: { flood: 'green' } });
  const unplanted = tick();
  prove('pacing', { pacing: { ...(PASSING['pacing']?.['pacing'] as object), counted_in: 'blocks' } });
  const calls = tick();
  prove('pacing');
  const proved = tick();
  return { optedOut, firmware, none, unplanted, calls, proved };
}

/** D on its own branch (KWB-578, KWB-579): owed by default (KWB-626); the controls report says no control shows a raw value and a centred ring starts at its zero. */
function runDisplay(dir: string, layout: object, prove: Prove, tick: () => number | null): Record<'optedOut' | 'none' | 'raw' | 'rawUnplanted' | 'ring' | 'ringUnplanted' | 'mod' | 'modUnplanted' | 'proved', number | null> {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'what the branch before left');
  git(dir, 'switch', '-q', '-c', 'work/display', 'main');
  commitFiles(dir, 'the display change', { 'src/audio/Voice.cpp': 'v11\n' });
  const only = { launched: false, follows: false, voices: false, layers: false, acts: false, guard: false };
  put(join(dir, '.claude/layout.json'), toJson({ ...layout, appProof: { ...only, controls: { display: false } } }));
  prove('controls', { display: undefined });
  const optedOut = tick();
  put(join(dir, '.claude/layout.json'), toJson({ ...layout, appProof: only })); // owed by default (KWB-626)
  const display = { raw_shown: 0, centred_ring: 'zero', mod_ring: 'live' };
  const plants = { ...(PASSING['controls']?.['plants'] as object), 'raw-value': 'red', 'ring-from-start': 'red', 'static-mod-ring': 'red' };
  const judged = (change: Record<string, unknown>): number | null => { prove('controls', { display, plants, ...change }); return tick(); };
  prove('controls', { display: undefined });
  const none = tick();
  const raw = judged({ display: { ...display, raw_shown: 2 } });
  const rawUnplanted = judged({ plants: { ...plants, 'raw-value': 'green' } });
  const ring = judged({ display: { ...display, centred_ring: 'start' } });
  const ringUnplanted = judged({ plants: { ...plants, 'ring-from-start': 'green' } });
  const mod = judged({ display: { ...display, mod_ring: 'static' } });
  const modUnplanted = judged({ plants: { ...plants, 'static-mod-ring': 'green' } });
  const proved = judged({});
  return { optedOut, none, raw, rawUnplanted, ring, ringUnplanted, mod, modUnplanted, proved };
}
