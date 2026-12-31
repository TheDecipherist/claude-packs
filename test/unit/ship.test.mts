// `npm run ship` (KWB-455): the last tag, where the CHANGELOG section goes, the steps a stopped ship skips, the command line, and the tokens read
// by name from an env file. Judged here without git, npm or GitHub; the release's own steps are judged in release.test.mts.
import { fileURLToPath } from 'node:url';
import { chmodSync, readFileSync } from 'node:fs';
import { assert, join, spawnSync, test } from '../kit-cli.mts';
import { put, scratchDir } from '../../packs/base/hooks/lib/files.mts';
import { notesFor } from '../../scripts/release-version.mts';
import { releaseDraft } from '../../scripts/changelog.mts';
import { gateFor } from '../../scripts/ship.mts';
import { shipEnv, npmrcLine, parseEnvFile } from '../../scripts/ship-env.mts';
import { foldSections, lastTag, unpublishedSections, parseShipArgs, shipTodo, withDraft } from '../../scripts/ship-plan.mts';

test('the last release tag is the highest plain vX.Y.Z, compared as numbers', () => {
  assert.equal(lastTag(['v2.0.4', 'v2.0.10', 'v2.0.9', 'v1.9.9']), 'v2.0.10');
  assert.equal(lastTag(['v2.0.4', 'v2.1.0-rc.1', 'latest', '']), 'v2.0.4', 'a prerelease or a stray tag is not a release');
  assert.equal(lastTag([]), null);
});

test('the draft goes above the newest section, and a version that has a section of any kind is left as it is', () => {
  const log = '# Changelog\n\n## 2.0.4 (2026-12-18)\n\n- old\n';
  const draft = '## 2.0.5 (unreleased: b)\n\n### Added\n\n- a change\n';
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
  assert.match(gate[2] ?? '', /npm run build && npm run check && CLAUDE_PACKS_FAILED_TO="\$PWD\/build\/ship-gate\.failed" "\$@"/, 'the run writes the list of red test files (KWB-596)');
  assert.match(gate[2] ?? '', /build\/ship-gate\.log/);
  assert.match(gate[2] ?? '', /re-running alone: \$failed/, 'a red is run again alone, one file at a time');
  assert.match(gate[2] ?? '', /CLAUDE_PACKS_TEST_CORES=1 node \S*run-tests\.mjs \$failed/, 'through the kit\'s one way to start tests, one file at a time');
  assert.match(gate[2] ?? '', /\[ -n "\$failed" \] \|\| \{ tail/, 'a red naming no test file (a build, the type check) stops at once');
  assert.deepEqual(gate.slice(-4), ['node', 'scripts/test-changed.mjs', '--base', 'v2.0.4']);
  const quiet = gateFor(process.cwd(), 'v2.0.4');
  const at = quiet.indexOf('--') + 1;
  assert.deepEqual(quiet.slice(at, at + 3), ['node', '.claude/tools/quiet-test.mjs', 'node'], 'quiet-test takes the whole command, program first');
});

// KWB-658: the gate started six test files at once on a machine at load 22 over a ceiling of 14
test('the gate asks the load governor for its share and runs the tests with what it is given', () => {
  const picker = gateFor('/nowhere', 'v2.0.4').slice(4);
  assert.match(picker[1] ?? '', /governed\.mjs$/);
  assert.deepEqual(picker.slice(2, 5), ['--for', 'test', '--']);
  const dir = scratchDir('ship-share-');
  const env = { ...process.env, CLAUDE_PACKS_GOVERNOR_DIR: join(dir, 'state'), CLAUDE_PACKS_GOVERNOR_LOAD: '0', CLAUDE_PACKS_GOVERNED: undefined, CLAUDE_PACKS_TEST_CORES: '2' };
  const said = spawnSync(picker[0] ?? '', [...picker.slice(1, 5), 'sh', '-c', 'echo "$CLAUDE_PACKS_GOVERNED:$CLAUDE_PACKS_TEST_CORES"'], { cwd: dir, env, encoding: 'utf8' });
  assert.match(said.stdout, /^g[0-9a-f]+:[12]$/m, said.stderr);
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
  const draft = releaseDraft('2.0.9', 'b', [['docs/changes/b.md', '## Added\n\n- npm run ship (KWB-455).\n']], folded.bodies);
  assert.match(draft, /rm after cd\.\*\*[\s\S]*Arrows\.|Arrows\.[\s\S]*rm after cd/, 'the taken sections are in');
  const out = withDraft(folded.text, '2.0.9', draft).text;
  assert.equal([...out.matchAll(/^## /gm)].length, 2, 'one new section and 2.0.4: no unpublished section is left beside it');
  assert.equal(notesFor(out, '2.0.9').includes('Arrows'), true);
});

test('the gate runs a red file again alone: green alone is load and passes, red alone stays red, and a red naming no file stops at once (KWB-469)', () => {
  const run = (alone: string, named: boolean, picker = ''): number | null => {
    const dir = scratchDir('ship-gate-');
    put(join(dir, 'bin', 'npm'), '#!/bin/sh\nexit 0\n');
    chmodSync(join(dir, 'bin', 'npm'), 0o755);
    put(join(dir, 'test', 'a.test.mts'), alone);
    const gate = gateFor(dir, 'v2.0.4');
    const script = gate[2] ?? '';
    const said = picker === '' ? `echo "${join(dir, 'test', 'a.test.mts')}" >> "$CLAUDE_PACKS_FAILED_TO"; exit 1` : picker;
    return spawnSync('sh', ['-c', script, 'sh', 'sh', '-c', said], { cwd: dir, env: { ...process.env, NODE_TEST_CONTEXT: undefined, PATH: `${join(dir, 'bin')}:${process.env.PATH ?? ''}` }, encoding: 'utf8' }).status;
  };
  const green = "import { test } from 'node:test'; test('a', () => {});\n";
  const red = "import { test } from 'node:test'; import assert from 'node:assert/strict'; test('a', () => { assert.equal(1, 2); });\n";
  assert.equal(run(green, true), 0, 'red beside others, green alone');
  assert.equal(run(red, true), 1, 'red alone too');
  assert.equal(run(green, false, 'echo "error TS2322"; exit 1'), 1, 'a red that names no test file is not run again');
  assert.equal(run(green, false, 'exit 0'), 0);
  assert.equal(run(green, false, 'echo "! a failure in rig.mts" >> "$CLAUDE_PACKS_FAILED_TO"; exit 1'), 1, 'a failure that maps to no test file refuses (KWB-596)');
});

// KWB-596: a contract test is declared in a helper (test/hooks/hook-rig.mts); the re-run runs the test file, never the helper
test('the gate runs again the test file that declared a red contract, never the helper it is written in (KWB-596)', () => {
  const runner = fileURLToPath(new URL('../../scripts/run-tests.mts', import.meta.url));
  const run = (body: string): { status: number | null; out: string } => {
    const dir = scratchDir('ship-gate-rig-');
    put(join(dir, 'bin', 'npm'), '#!/bin/sh\nexit 0\n');
    chmodSync(join(dir, 'bin', 'npm'), 0o755);
    put(join(dir, 'test', 'rig.mts'), "import { test } from 'node:test';\nexport const contract = (body: () => void): void => { test('contract', body); };\n");
    put(join(dir, 'test', 'a.test.mts'), `import assert from 'node:assert/strict';\nimport { existsSync, writeFileSync } from 'node:fs';\nimport { contract } from './rig.mts';\ncontract(() => { ${body} });\n`);
    const script = gateFor(dir, 'v2.0.4')[2] ?? '';
    const env = { ...process.env, NODE_TEST_CONTEXT: undefined, PATH: `${join(dir, 'bin')}:${process.env.PATH ?? ''}` };
    const r = spawnSync('sh', ['-c', script, 'sh', process.execPath, runner, join(dir, 'test', 'a.test.mts')], { cwd: dir, env, encoding: 'utf8' });
    return { status: r.status, out: r.stdout };
  };
  const red = run('assert.equal(1, 2);');
  assert.equal(red.status, 1, `a red contract stays red: ${red.out}`);
  assert.match(red.out, /re-running alone: \S*a\.test\.mts/, 'the test file is run again');
  assert.doesNotMatch(red.out, /re-running alone:.*rig\.mts/, 'never the helper');
  const once = run("const seen = new URL('./seen', import.meta.url); if (!existsSync(seen)) { writeFileSync(seen, ''); assert.fail('load'); }");
  assert.equal(once.status, 0, `green alone passes: ${once.out}`);
});
