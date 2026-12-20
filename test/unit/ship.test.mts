// `npm run ship` (KWB-455): the last tag, the CHANGELOG draft, the steps a stopped ship skips, the command line, and the tokens read
// by name from an env file. Judged here without git, npm or GitHub; the release's own steps are judged in release.test.mts.
import { chmodSync, readFileSync } from 'node:fs';
import { assert, join, spawnSync, test } from '../kit-cli.mts';
import { put, scratchDir } from '../../packs/base/hooks/lib/files.mts';
import { notesFor } from '../../scripts/release-version.mts';
import { gateFor } from '../../scripts/ship.mts';
import { shipEnv, npmrcLine, parseEnvFile } from '../../scripts/ship-env.mts';
import { changelogDraft, foldSections, kwbIds, lastTag, unpublishedSections, parseShipArgs, shipTodo, withDraft } from '../../scripts/ship-plan.mts';

test('the last release tag is the highest plain vX.Y.Z, compared as numbers', () => {
  assert.equal(lastTag(['v2.0.4', 'v2.0.10', 'v2.0.9', 'v1.9.9']), 'v2.0.10');
  assert.equal(lastTag(['v2.0.4', 'v2.1.0-rc.1', 'latest', '']), 'v2.0.4', 'a prerelease or a stray tag is not a release');
  assert.equal(lastTag([]), null);
});

const SUBJECTS = [
  'KWB-449 closed with its fix and gate: the hook is red with the search off. A second sentence that is left out.',
  'KWB-448, KWB-449 gate fixes (not yet re-gated): the rule names its check',
  'release 2.0.4: the version',
  'KWB-450 in progress (not yet gated): the half',
  'KWB-451 logged before the fix: the log line',
  'Merge remote-tracking branch origin/main into work/x',
  `KWB-3 ${'a very long subject '.repeat(12)}`,
];

test('the draft names the faults once in number order, one short line per commit, and leaves out release and merge commits', () => {
  assert.deepEqual(kwbIds(SUBJECTS), ['KWB-3', 'KWB-448', 'KWB-449', 'KWB-450', 'KWB-451']);
  const draft = changelogDraft('2.0.5', 'work/2.0.7-x', SUBJECTS);
  assert.match(draft, /^## 2\.0\.5 \(unreleased: work\/2\.0\.7-x\)$/m);
  assert.match(draft, /\*\*Faults named:\*\* KWB-3, KWB-448, KWB-449\./);
  assert.doesNotMatch(draft, /release 2\.0\.4|Merge remote|in progress|logged before/);
  assert.doesNotMatch(draft, /second sentence/, 'a subject is cut at its first sentence');
  assert.ok(draft.split('\n').every((l) => l.length < 140), 'every line is short');
  assert.equal(notesFor(draft, '2.0.5').split('\n').length, 4, 'the release can read its notes from the draft');
  const many = changelogDraft('2.0.5', 'b', Array.from({ length: 14 }, (_, i) => `change number ${i}`));
  assert.match(many, /- and 4 more commits\./);
  assert.throws(() => changelogDraft('2.0.5', 'b', ['release 2.0.4: the version']), /nothing to ship/);
});

test('the draft goes above the newest section, and a version that has a section of any kind is left as it is', () => {
  const log = '# Changelog\n\n## 2.0.4 (2026-12-18)\n\n- old\n';
  const draft = changelogDraft('2.0.5', 'b', ['a change']);
  const out = withDraft(log, '2.0.5', draft);
  assert.equal(out.changed, true);
  assert.ok(out.text.indexOf('## 2.0.5') < out.text.indexOf('## 2.0.4'));
  assert.equal(withDraft(out.text, '2.0.5', draft).changed, false, 'run again, nothing changes');
  assert.equal(withDraft('# C\n\n## 2.0.5 (2026-12-19)\n\n- x\n', '2.0.5', draft).changed, false, 'a dated section counts');
  assert.equal(withDraft('# C\n\n## 2.0.50 (2026-12-19)\n\n- x\n', '2.0.5', draft).changed, true, 'a version is matched whole');
});

test('a stopped ship skips what is done: the merge when main is in, the draft when it is written, everything but the proof once landed', () => {
  assert.deepEqual(shipTodo({ trunkInBranch: false, sectionPresent: false, landed: false }), ['lock', 'merge', 'draft', 'release', 'prove']);
  assert.deepEqual(shipTodo({ trunkInBranch: true, sectionPresent: false, landed: false }), ['lock', 'draft', 'release', 'prove']);
  assert.deepEqual(shipTodo({ trunkInBranch: true, sectionPresent: true, landed: false }), ['lock', 'release', 'prove']);
  assert.deepEqual(shipTodo({ trunkInBranch: false, sectionPresent: false, landed: true }), ['release', 'prove'], 'landed: the release finishes publish, tag and GitHub release');
});

test('the command line: patch by default, one kind at most, --dry-run and --root, anything else refused', () => {
  const now = new Date('2026-12-19T10:00:00Z');
  assert.deepEqual(parseShipArgs([], '/kit', now), { root: '/kit', kind: 'patch', dryRun: false, date: '2026-12-19', projects: true });
  assert.deepEqual(parseShipArgs(['--minor', '--dry-run'], '/kit', now), { root: '/kit', kind: 'minor', dryRun: true, date: '2026-12-19', projects: true });
  assert.equal((parseShipArgs(['--major', '--root', '/x'], '/kit', now) as { root: string }).root, '/x');
  assert.match(String(parseShipArgs(['--minor', '--major'], '/kit', now)), /one kind/);
  assert.match(String(parseShipArgs(['--force'], '/kit', now)), /unknown option --force/);
  assert.match(String(parseShipArgs(['--root'], '/kit', now)), /--root needs a folder/);
});

test('--no-projects leaves the projects alone, and is no unknown option', () => {
  const now = new Date('2026-12-19T10:00:00Z');
  assert.equal((parseShipArgs(['--no-projects'], '/kit', now) as { projects: boolean }).projects, false);
});

test('the gate builds, checks and runs the tests the changes reach against the last release tag, and keeps its output in a file', () => {
  const gate = gateFor('/nowhere', 'v2.0.4');
  assert.deepEqual(gate.slice(0, 2), ['sh', '-c']);
  assert.match(gate[2] ?? '', /npm run build && npm run check && "\$@"/);
  assert.match(gate[2] ?? '', /build\/ship-gate\.log/);
  assert.match(gate[2] ?? '', /re-running alone: \$failed/, 'a red is run again alone, one file at a time');
  assert.match(gate[2] ?? '', /CLAUDE_PACKS_TEST_CORES=1 node \S*run-tests\.mjs \$failed/, 'through the kit\'s one way to start tests, one file at a time');
  assert.match(gate[2] ?? '', /\[ -n "\$failed" \] \|\| \{ tail/, 'a red naming no test file (a build, the type check) stops at once');
  assert.deepEqual(gate.slice(-4), ['node', 'scripts/test-changed.mjs', '--base', 'v2.0.4']);
  const quiet = gateFor(process.cwd(), 'v2.0.4').slice(4, 7);
  assert.deepEqual(quiet.slice(0, 3), ['node', '.claude/tools/quiet-test.mjs', 'node'], 'quiet-test takes the whole command, program first');
});

test('tokens are read by name from the env file into the commands\' environment only; the npmrc names the variable, never the value', () => {
  assert.deepEqual(parseEnvFile('# c\nA=1\nexport B="two words"\n  C=\'3\'\nnot a line\n'), { A: '1', B: 'two words', C: '3' });
  assert.equal(npmrcLine('NPM_X'), '//registry.npmjs.org/:_authToken=${NPM_X}\n');
  const dir = scratchDir('ship-env-');
  const file = `${dir}/.env`;
  put(file, 'PERSONAL_GITHUB_TOKEN=gh-value-1\nTHEDECIPHERIST_NPM_TOKEN=npm-value-2\n');
  const got = shipEnv({ PATH: '/bin' }, file);
  assert.deepEqual(got.missing, []);
  assert.equal(got.env.GH_TOKEN, 'gh-value-1');
  assert.equal(got.env.THEDECIPHERIST_NPM_TOKEN, 'npm-value-2');
  const rc = readFileSync(got.env.NPM_CONFIG_USERCONFIG ?? '', 'utf8');
  assert.match(rc, /\$\{THEDECIPHERIST_NPM_TOKEN\}/);
  assert.doesNotMatch(rc, /npm-value-2/, 'the value is never in the file');
  got.done();
  const none = shipEnv({ PATH: '/bin' }, `${dir}/missing`);
  assert.deepEqual(none.missing, ['PERSONAL_GITHUB_TOKEN', 'THEDECIPHERIST_NPM_TOKEN']);
  none.done();
  const named = shipEnv({ KIT_NPM_TOKEN_VAR: 'MY_NPM', MY_NPM: 'v', GH_TOKEN: 'g' }, `${dir}/missing`);
  assert.deepEqual(named.missing, [], 'the names come from configuration, the environment first');
  named.done();
});

const MAIN = '# Changelog\n\n## 2.0.8 (2026-12-19)\n\n- **Arrows.** KWB-454 the patch display.\n\n## 2.0.5 (2026-12-19)\n\n- **rm after cd.** KWB-453 refused.\n\n## 2.0.4 (2026-12-18)\n\n- old\n';
const TAGS = ['v2.0.3', 'v2.0.4'];

test('a version on main that no tag names is unpublished: the ship takes it in, never skips it or publishes it twice', () => {
  assert.deepEqual(unpublishedSections(MAIN, TAGS, '2.0.9'), ['2.0.5', '2.0.8'], 'oldest first; the released 2.0.4 and the target are not taken');
  assert.deepEqual(unpublishedSections(MAIN, [...TAGS, 'v2.0.5', 'v2.0.8'], '2.0.9'), [], 'tagged: released already');
  assert.deepEqual(unpublishedSections(MAIN, TAGS, '2.0.8'), ['2.0.5'], 'the version being shipped is its own section');
  const folded = foldSections(MAIN, ['2.0.5', '2.0.8']);
  assert.doesNotMatch(folded.text, /2\.0\.5|2\.0\.8/);
  assert.match(folded.text, /## 2\.0\.4/);
  assert.equal(folded.bodies.length, 2);
  const draft = changelogDraft('2.0.9', 'b', ['KWB-453 the rm fix', 'KWB-455 npm run ship', 'a plain change'], folded.bodies);
  assert.match(draft, /Faults named:\*\* KWB-453, KWB-454, KWB-455\./);
  assert.match(draft, /\*\*rm after cd\.\*\*[\s\S]*\*\*Arrows\.\*\*/, 'the taken sections are in, oldest first');
  assert.doesNotMatch(draft, /KWB-453 the rm fix/, 'a commit the taken sections already cover is not listed again');
  assert.match(draft, /- KWB-455 npm run ship/);
  assert.match(draft, /- a plain change/);
  const out = withDraft(folded.text, '2.0.9', draft).text;
  assert.equal([...out.matchAll(/^## /gm)].length, 2, 'one new section and 2.0.4: no unpublished section is left beside it');
  assert.equal(notesFor(out, '2.0.9').includes('Arrows'), true);
  assert.doesNotThrow(() => changelogDraft('2.0.9', 'b', [], ['- only the taken ones']), 'taken sections alone are a release');
});

test('the gate runs a red file again alone: green alone is load and passes, red alone stays red, and a red naming no file stops at once (KWB-469)', () => {
  const run = (alone: string, named: boolean, picker = ''): number | null => {
    const dir = scratchDir('ship-gate-');
    put(join(dir, 'bin', 'npm'), '#!/bin/sh\nexit 0\n');
    chmodSync(join(dir, 'bin', 'npm'), 0o755);
    put(join(dir, 'test', 'a.test.mts'), alone);
    const gate = gateFor(dir, 'v2.0.4');
    const script = gate[2] ?? '';
    const said = picker === '' ? `echo "test at ${join(dir, 'test', 'a.test.mts')}:1:1"; exit 1` : picker;
    return spawnSync('sh', ['-c', script, 'sh', 'sh', '-c', said], { cwd: dir, env: { ...process.env, NODE_TEST_CONTEXT: undefined, PATH: `${join(dir, 'bin')}:${process.env.PATH ?? ''}` }, encoding: 'utf8' }).status;
  };
  const green = "import { test } from 'node:test'; test('a', () => {});\n";
  const red = "import { test } from 'node:test'; import assert from 'node:assert/strict'; test('a', () => { assert.equal(1, 2); });\n";
  assert.equal(run(green, true), 0, 'red beside others, green alone');
  assert.equal(run(red, true), 1, 'red alone too');
  assert.equal(run(green, false, 'echo "error TS2322"; exit 1'), 1, 'a red that names no test file is not run again');
  assert.equal(run(green, false, 'exit 0'), 0);
});
