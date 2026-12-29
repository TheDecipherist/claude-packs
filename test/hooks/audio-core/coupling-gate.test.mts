// coupling-gate and the coupling tool (KWB-572): the hook's contract, both selftests, the trace, the builder and the generated test.
import { pathToFileURL } from 'node:url';
import { assert, join, mkdirSync, readFileSync, run, spawnSync, test, writeFileSync } from '../../kit-cli.mts';
import { fixture, write } from '../../fixtures/installs.mts';
import { holdsTheContract } from '../hook-rig.mts';
const INSTALL = fixture('synth-creator');
run(INSTALL, 'add', 'audio-core');

// The libraries are read from the install: a pack's lib finds base's beside it only there.
const lib = async (name: string) => await import(pathToFileURL(join(INSTALL, '.claude/hooks/lib', name)).href);
const { downstream, parseMap } = await lib('couplings.mjs');
const { detect, mergeCandidates, staticCandidates } = await lib('couplings-scan.mjs');
const { MAP } = await lib('coupling-selftest.mjs');

holdsTheContract({
  hook: 'coupling-gate.mjs',
  dir: () => INSTALL,
  same: (project) => ({ payload: write(join(project, 'src/app/Page.h'), 'juce::ComboBox dest;\n'), status: 2 }),
});

test('the installed hook and tool prove themselves', () => {
  for (const file of ['hooks/coupling-gate.mjs', 'tools/coupling.mjs']) {
    const r = spawnSync('node', [join(INSTALL, '.claude', file), '--selftest'], { encoding: 'utf8' });
    assert.equal(r.status, 0, `${file}: ${r.stderr}${r.stdout}`);
  }
});

test('the trace walks the whole way down, and a loop once', () => {
  const map = structuredClone(MAP);
  map.couplings.push({ element: 'lamp', kind: 'lamp', area: 'other', code: [], source: 'x', shows: [{ target: 'dest' }] });
  map.couplings[1] = { element: 'scene', kind: 'switch', area: 'free-eg', code: [], source: 'x', shows: [{ target: 'lamp' }] };
  assert.deepEqual(downstream(map, 'dest').map((l: { from: string; to: string }) => `${l.from}>${l.to}`), ['dest>scene', 'scene>lamp', 'lamp>dest']);
  assert.equal(parseMap(null, 'design/couplings.json').map, null);
});

test('the static read finds a block that reads one element and writes another, and merging drops what the map covers', () => {
  const found = staticCandidates(MAP, ['void f() { int x = dest.getSelectedId(); scene.setState(x); }']);
  assert.deepEqual(found.map((c: { from: string; to: string; kind: string }) => `${c.from}>${c.to} ${c.kind}`), ['dest>scene resets']);
  assert.deepEqual(mergeCandidates(MAP, found).candidates, []);
  const bare = { ...MAP, couplings: MAP.couplings.map(({ resets: _resets, ...row }: Record<string, unknown>) => row) };
  assert.equal(mergeCandidates(bare, found).candidates?.length, 1);
  assert.deepEqual(detect(null, 'juce::ComboBox shape;\nclass FreeEgPage final {};\nclass Other;\n').map((e: { name: string }) => e.name), ['shape', 'FreeEgPage']);
});

test('gen names the elements\' files in the test\'s command, so a picker that reads the command reaches it', () => {
  const dir = fixture('synth-creator');
  run(dir, 'add', 'audio-core');
  mkdirSync(join(dir, 'design'), { recursive: true });
  writeFileSync(join(dir, 'design/couplings.json'), JSON.stringify(MAP));
  const out = join(dir, 'coupling.cmake');
  assert.equal(spawnSync('node', [join(dir, '.claude/tools/coupling.mjs'), 'gen', '--dir', dir, '--cmake', out]).status, 0);
  assert.match(readFileSync(out, 'utf8'), /add_test\(NAME coupling\.map .*"--of" .*src\/app\/Page\.cpp"/);
});
