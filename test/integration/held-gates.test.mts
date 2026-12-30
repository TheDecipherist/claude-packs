// A piece of an installed pack that does not run is never silent (KWB-610): every piece comes on at update unless the pack holds it
// off or the project declines it with a reason (KWB-626), and `inventory` lists every piece that does not run. A logged bug whose kit prevention does not run here says so (KWB-611).
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { parseJson, toJson } from '../../packs/base/hooks/lib/json.mts';
import { notRunning } from '../../packs/base/hooks/lib/bug-running.mts';
import { synthBecause, synthPacks } from '../../lib/synth.mts';
import { fixture, withLayout } from '../fixtures/installs.mts';
import { assert, cli, fresh, join, test, writeFileSync } from '../kit-cli.mts';

const HOOK = 'hooks/file-size-guard.mjs';   // one that is not on by default
/** The install as a project set up before the hook existed holds it: no file, no lock entry. */
function before(): string {
  const dir = fixture('base');
  rmSync(join(dir, '.claude', HOOK));
  const file = join(dir, '.claude/claude-packs.lock.json');
  const lock = parseJson<{ files: Record<string, string> }>(readFileSync(file, 'utf8'));
  assert.ok(lock);
  delete lock.files[`.claude/${HOOK}`];
  writeFileSync(file, toJson(lock));
  return dir;
}
const said = (r: { stdout: string; stderr: string }): string => r.stdout + r.stderr;

test('a new hook of a pack the project had switches on at update; a decline with its reason keeps it off, a bare one does not (KWB-610, KWB-626)', () => {
  const dir = before();
  withLayout(dir, () => ({ declined: { [HOOK]: 'this project searches its archive by hand' } }));
  const declined = cli(dir, 'update');
  assert.equal(declined.status, 0, said(declined));
  assert.equal(existsSync(join(dir, '.claude', HOOK)), false);
  assert.match(said(cli(dir, 'inventory')), /hooks\/file-size-guard\.mjs: declined: this project searches/);
  withLayout(dir, () => ({ declined: { [HOOK]: '' } }));
  const bare = cli(dir, 'update');
  assert.equal(bare.status, 0, said(bare));
  assert.ok(existsSync(join(dir, '.claude', HOOK)), 'no reason, no decline: it comes on');
});

test('a plain update brings the project level, and so does `update --all` (KWB-610, KWB-626)', () => {
  const dir = before();
  assert.match(said(cli(dir, 'inventory')), /hooks\/file-size-guard\.mjs: not installed/);
  const r = cli(dir, 'update');
  assert.equal(r.status, 0, said(r));
  assert.ok(existsSync(join(dir, '.claude', HOOK)));
  assert.equal(cli(dir, 'inventory').status, 0);
  const all = before();
  assert.equal(cli(all, 'update', '--all').status, 0);
  assert.ok(existsSync(join(all, '.claude', HOOK)));
});

test('a kit prevention that does not run here is reported, by the lookup and by doctor, until it runs (KWB-611)', () => {
  const dir = before();
  writeFileSync(join(dir, 'bugs.md'), '| id | date | what | where |\n|---|---|---|---|\n| B-1 | 2026-12-30 | an agent searched the whole disk | home **[closed 2026-12-30]** Prevention: kit: file-size-guard @ abc1234 |\n');
  assert.deepEqual(notRunning('kit: file-size-guard @ abc1234', dir), ['file-size-guard']);
  assert.match(said(cli(dir, 'doctor')), /B-1.*file-size-guard.*does not run/);
  assert.equal(cli(dir, 'update', '--all').status, 0);
  assert.deepEqual(notRunning('kit: file-size-guard @ abc1234', dir), []);
  assert.deepEqual(notRunning('kit: the CLAUDE.md block', dir), [], 'words that name no kit item are not judged');
  assert.deepEqual(notRunning('kit: gnu-shell, kit-worktree @ abc1234', dir), [], 'a global piece or a command is no item of a pack');
});

test('a synth gets synth-creator and its packs whatever it was set up with, and doctor fails one without them (KWB-613)', () => {
  assert.equal(synthBecause(fresh('x-'), { guards: { instrument: { kind: 'reproduction' } } } as never), 'layout.json has guards.instrument');
  assert.ok(synthPacks({ guards: { instrument: { kind: 'reproduction' } } } as never).includes('reverse-engineering'));
  const dir = fixture('base');
  writeFileSync(join(dir, 'CMakeLists.txt'), 'juce_add_plugin(A IS_SYNTH TRUE NEEDS_MIDI_INPUT TRUE)\n');
  assert.match(said(cli(dir, 'doctor')), /a synth .* without synth-creator/);
  const r = cli(dir, 'update');
  const lock = parseJson<{ installed: string[] }>(readFileSync(join(dir, '.claude/claude-packs.lock.json'), 'utf8'));
  for (const pack of ['synth-creator', 'audio-core', 'instrument-shell', 'midi', 'sound-design']) assert.ok(lock?.installed.includes(pack), `${pack}\n${said(r)}`);
});
