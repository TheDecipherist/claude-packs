// A piece of an installed pack that does not run is never silent (KWB-610): `update` ends red and `doctor` fails while a hook or
// check is held back with no answer; `update --all` brings the project level, a reason in layout.json declines one, and
// `inventory` lists every piece that does not run. A logged bug whose kit prevention does not run here says so (KWB-611).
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

test('a held-back hook ends update red and fails doctor until it is declined with a reason (KWB-610)', () => {
  const dir = before();
  const update = cli(dir, 'update');
  assert.equal(update.status, 1, said(update));
  assert.match(said(update), /PROBLEM: hooks\/file-size-guard\.mjs \(pack base\) is held back/);
  assert.equal(cli(dir, 'doctor').status, 1);
  withLayout(dir, () => ({ declined: { [HOOK]: '' } }));
  assert.equal(cli(dir, 'update').status, 1, 'no reason, no answer');
  withLayout(dir, () => ({ declined: { [HOOK]: 'this project searches its archive by hand' } }));
  const declined = cli(dir, 'update');
  assert.equal(declined.status, 0, said(declined));
  assert.equal(existsSync(join(dir, '.claude', HOOK)), false);
  assert.match(said(cli(dir, 'inventory')), /hooks\/file-size-guard\.mjs: declined: this project searches/);
});

test('`update --all` brings the project level (KWB-610)', () => {
  const dir = before();
  assert.match(said(cli(dir, 'inventory')), /hooks\/file-size-guard\.mjs: held back/);
  const r = cli(dir, 'update', '--all');
  assert.equal(r.status, 0, said(r));
  assert.ok(existsSync(join(dir, '.claude', HOOK)));
  assert.equal(cli(dir, 'inventory').status, 0);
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

test('a synth gets synth-creator and its packs whatever init was told, and doctor fails one without them (KWB-613)', () => {
  const synth = 'juce_add_plugin(A IS_SYNTH TRUE NEEDS_MIDI_INPUT TRUE)\n';
  assert.equal(synthBecause(fresh('x-'), { guards: { instrument: { kind: 'reproduction' } } } as never), 'layout.json has guards.instrument');
  assert.ok(synthPacks({ guards: { instrument: { kind: 'reproduction' } } } as never).includes('reverse-engineering'));
  const dir = fresh('synth-');
  writeFileSync(join(dir, 'CMakeLists.txt'), synth);
  const r = cli(dir, 'init', 'cpp');
  const lock = parseJson<{ installed: string[] }>(readFileSync(join(dir, '.claude/claude-packs.lock.json'), 'utf8'));
  for (const pack of ['synth-creator', 'audio-core', 'instrument-shell', 'midi', 'sound-design']) assert.ok(lock?.installed.includes(pack), `${pack}\n${said(r)}`);
  const plain = fixture('base');
  writeFileSync(join(plain, 'CMakeLists.txt'), synth);
  assert.match(said(cli(plain, 'doctor')), /a synth .* without synth-creator/);
});
