// linked-repos.mts (KWB-476): the end of a session names the unmerged branches of the reference library, which git-guard's own
// branch look never read: work/esp4-interpreter held the ESP-4 interpreter, merged nowhere, and no session said so.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { gitRun } from '../../../packs/base/hooks/lib/git-run.mts';
import { parseJson } from '../../../packs/base/hooks/lib/json.mts';
import { linkedRepos, unmergedNote } from '../../../packs/base/hooks/lib/linked-repos.mts';
import { stopVerdict } from '../../../packs/base/hooks/lib/stop-verdict.mts';

const WHO = { name: 'kit', email: 'kit@example.invalid' };

function git(cwd: string, ...args: string[]): void {
  const r = gitRun(args, { cwd, env: { PATH: process.env['PATH'] }, identity: WHO });
  assert.ok(r.ok, `git ${args.join(' ')}: ${r.stderr}`);
}

/** A machine: a home with projects/reference-library (main, one merged branch, work/esp4-interpreter ahead) and a project. */
function machine(): { home: string; project: string; library: string } {
  const home = scratchDir('linked-home-');
  const library = join(home, 'projects', 'reference-library');
  const project = join(home, 'projects', 'synth');
  for (const dir of [library, project]) { put(join(dir, 'README.md'), 'x\n'); git(dir, 'init', '-q', '-b', 'main'); git(dir, 'add', 'README.md'); git(dir, 'commit', '-q', '-m', 'first'); }
  git(library, 'branch', 'work/merged');
  git(library, 'checkout', '-q', '-b', 'work/esp4-interpreter');
  put(join(library, 'toolchain/emulators/esp4/esp4.py'), 'x\n');
  git(library, 'add', '.'); git(library, 'commit', '-q', '-m', 'ESP-4 interpreter, rounds 7 to 10');
  git(library, 'checkout', '-q', 'main');
  return { home, project, library };
}

test('the library branch no trunk holds is named, the merged one and the trunk are not', () => {
  const { home, project } = machine();
  const note = unmergedNote(project, { HOME: home, PATH: process.env['PATH'] }, {});
  assert.match(note ?? '', /work\/esp4-interpreter, 1 commit\(s\) its trunk lacks \(ESP-4 interpreter/);
  assert.doesNotMatch(note ?? '', /work\/merged/);
});

test('a library with every branch merged says nothing; no home reads no library; the project itself is left out', () => {
  const { home, project, library } = machine();
  git(library, 'merge', '-q', 'work/esp4-interpreter');
  assert.equal(unmergedNote(project, { HOME: home }, {}), null);
  assert.deepEqual(linkedRepos(project, {}, {}), []);
  assert.deepEqual(linkedRepos(library, { HOME: home }, {}), []);
});

test('guards.git.linked names one more repo, `~/` or relative to the project', () => {
  const { home, project } = machine();
  const other = join(home, 'projects', 'other');
  put(join(other, 'a.txt'), 'x\n'); git(other, 'init', '-q', '-b', 'main'); git(other, 'add', 'a.txt'); git(other, 'commit', '-q', '-m', 'a');
  git(other, 'checkout', '-q', '-b', 'work/wip'); put(join(other, 'b.txt'), 'x\n'); git(other, 'add', 'b.txt'); git(other, 'commit', '-q', '-m', 'wip'); git(other, 'checkout', '-q', 'main');
  const note = unmergedNote(project, { HOME: home }, { linked: ['~/projects/other', '../other'] });
  assert.match(note ?? '', /other: work\/wip/);
  assert.equal((note ?? '').match(/other: work\/wip/g)?.length, 1, 'the same repo named twice is said once');
});

test('the Stop says it once a session as a message, never a refusal, and again when the list changes', () => {
  const { home, project, library } = machine();
  const env = { HOME: home, PATH: process.env['PATH'] };
  const state = scratchDir('linked-state-');
  const first = stopVerdict(project, env, { stopCacheMs: 0 }, 's1', { stateDir: state });
  assert.equal(first.code, 0);
  assert.match(parseJson<{ systemMessage?: string }>(first.stdout)?.systemMessage ?? '', /work\/esp4-interpreter/);
  assert.doesNotMatch(stopVerdict(project, env, { stopCacheMs: 0 }, 's1', { stateDir: state }).stdout ?? '', /esp4/, 'told once');
  git(library, 'branch', 'work/another', 'work/esp4-interpreter');
  assert.match(stopVerdict(project, env, { stopCacheMs: 0 }, 's1', { stateDir: state }).stdout ?? '', /work\/another/);
});
