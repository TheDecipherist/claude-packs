// can-open (synth-creator's tool): a fake build tree in a temp folder with each fault planted (U27). The tool runs from an install.
import { utimesSync } from 'node:fs';
import { assert, fresh, join, mkdirSync, spawnSync, test, writeFileSync } from '../../kit-cli.mts';
import { fixture } from '../../fixtures/installs.mts';

const dir = fixture('synth-creator');
const TOOL = join(dir, '.claude/tools/can-open.mjs');
const at = (file: string, seconds: number): void => utimesSync(file, seconds, seconds);

/** A project: a source, an asset, a Release binary holding the asset's bytes, built after the source. */
function tree(options: { stale?: boolean; leftover?: boolean; dropAsset?: boolean }) {
  const root = fresh('can-open-');
  mkdirSync(join(root, 'src'), { recursive: true });
  mkdirSync(join(root, 'build/Release'), { recursive: true });
  writeFileSync(join(root, 'src/voice.cpp'), 'code');
  writeFileSync(join(root, 'knob.bin'), 'KNOB-BYTES-123');
  const binary = join(root, 'build/Release/Synth');
  writeFileSync(binary, `head ${options.dropAsset ? '' : 'KNOB-BYTES-123'} tail MARK-7`);
  at(join(root, 'src/voice.cpp'), 1000);
  at(binary, options.stale ? 500 : 2000);
  if (options.leftover) {
    mkdirSync(join(root, 'build/RelWithDebInfo'), { recursive: true });
    writeFileSync(join(root, 'build/RelWithDebInfo/Synth'), 'old');
  }
  return { root, binary };
}
const check = (t: { root: string; binary: string }, ...more: string[]) =>
  spawnSync('node', [TOOL, join(t.root, 'build'), t.binary, '--source', join(t.root, 'src'), '--asset', join(t.root, 'knob.bin'), '--marker', 'MARK-7', ...more], { encoding: 'utf8' });

test('a fresh binary that holds its asset and marker passes, and the report names the file and its build time', () => {
  const t = tree({});
  const done = check(t);
  assert.equal(done.status, 0, done.stdout);
  assert.ok(done.stdout.includes(`launched: ${t.binary}`) && /built: 1970-01-01T00:33:20/.test(done.stdout));
});

test('a binary older than a changed source is named stale', () => {
  const done = check(tree({ stale: true }));
  assert.equal(done.status, 1);
  assert.match(done.stdout, /stale: .*Synth/);
});

test('a RelWithDebInfo folder left beside Release is named', () => {
  const done = check(tree({ leftover: true }));
  assert.equal(done.status, 1);
  assert.match(done.stdout, /RelWithDebInfo sits beside Release and sorts first/);
});

test('an asset whose bytes are not in the executable is named', () => {
  const done = check(tree({ dropAsset: true }));
  assert.equal(done.status, 1);
  assert.match(done.stdout, /asset not inside the launched file: .*knob\.bin/);
});

test('a missing marker is named, and a command without a launched file says how to use it', () => {
  const t = tree({});
  assert.match(check(t, '--marker', 'NOT-THERE').stdout, /marker not inside the launched file: "NOT-THERE"/);
  assert.equal(spawnSync('node', [TOOL], { encoding: 'utf8' }).status, 2);
});

test('a mistyped --source folder is a wrong use (exit 2), not a source that is never stale', () => {
  const t = tree({});
  const done = spawnSync('node', [TOOL, join(t.root, 'build'), t.binary, '--source', join(t.root, 'scr')], { encoding: 'utf8' });
  assert.equal(done.status, 2, done.stdout);
  assert.match(done.stderr, /--source.*scr/);
});

// KWB-372: the built bundle's Info.plist holds the usage description of every service the app touches, or macOS kills it there
function bundle(keys: Readonly<Record<string, string>>) {
  const root = fresh('can-open-bundle-');
  const app = join(root, 'build/Release/Synth.app');
  mkdirSync(join(app, 'Contents/MacOS'), { recursive: true });
  writeFileSync(join(app, 'Contents/MacOS/Synth'), 'binary');
  const rows = Object.entries(keys).map(([k, v]) => `  <key>${k}</key>\n  <string>${v}</string>\n`).join('');
  writeFileSync(join(app, 'Contents/Info.plist'), `<?xml version="1.0"?>\n<plist version="1.0">\n<dict>\n  <key>CFBundleName</key>\n  <string>Synth</string>\n${rows}</dict>\n</plist>\n`);
  return { root, app };
}
const usage = (b: { root: string; app: string }, launched: string, ...keys: string[]) =>
  spawnSync('node', [TOOL, join(b.root, 'build'), launched, ...keys.flatMap((k) => ['--usage', k])], { encoding: 'utf8' });

test('KWB-372: --usage passes when the bundle\'s Info.plist holds each usage description, read from the bundle or its executable', () => {
  const b = bundle({ NSMicrophoneUsageDescription: 'The vocoder listens.', NSBluetoothAlwaysUsageDescription: 'Bluetooth MIDI.' });
  const both = ['NSMicrophoneUsageDescription', 'NSBluetoothAlwaysUsageDescription'];
  assert.equal(usage(b, b.app, ...both).status, 0);
  assert.equal(usage(b, join(b.app, 'Contents/MacOS/Synth'), ...both).status, 0);
});

test('KWB-372: --usage names a usage description the Info.plist lacks or leaves empty, and a bundle with no Info.plist', () => {
  const b = bundle({ NSMicrophoneUsageDescription: 'The vocoder listens.', NSBluetoothAlwaysUsageDescription: '' });
  const r = usage(b, b.app, 'NSMicrophoneUsageDescription', 'NSBluetoothAlwaysUsageDescription', 'NSCameraUsageDescription');
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /Info\.plist lacks NSBluetoothAlwaysUsageDescription/);
  assert.match(r.stdout, /lacks NSCameraUsageDescription/);
  assert.doesNotMatch(r.stdout, /lacks NSMicrophoneUsageDescription/);
  const t = tree({});
  assert.match(usage({ root: t.root, app: t.binary }, t.binary, 'NSMicrophoneUsageDescription').stdout, /no Info\.plist/);
});
