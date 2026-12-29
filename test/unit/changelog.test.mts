// The CHANGELOG a user reads (KWB-574): each branch states its own changes in docs/changes/, the ship writes them under the release's
// version, and the README shows the last five releases, generated from the CHANGELOG.
import { fileURLToPath } from 'node:url';
import { assert, join, test } from '../kit-cli.mts';
import { put, readText, scratchDir } from '../../packs/base/hooks/lib/files.mts';
import { gitRun } from '../../packs/base/hooks/lib/git-run.mts';
import { changesFiles, readChanges, readmeChangelog, readmeDrift, releaseDraft, statedBy, unstated } from '../../scripts/changelog.mts';
import { notesFor } from '../../scripts/release-version.mts';

const KIT = fileURLToPath(new URL('../..', import.meta.url));
const ONE = '## Fixed\n\n- base: a false refusal is gone (KWB-2).\n\n## Added\n\n- base: a new hook (KWB-1).\n';

test('a branch states its changes under known headings, one ASCII line each; anything else is a problem', () => {
  const good = readChanges(ONE, 'a.md');
  assert.deepEqual(good.problems, []);
  assert.deepEqual(good.changes.Added, ['base: a new hook (KWB-1).']);
  assert.match(readChanges('## Improved\n\n- x\n', 'a.md').problems.join(), /unknown heading "Improved"/);
  assert.match(readChanges('- x\n', 'a.md').problems.join(), /under no heading/);
  assert.match(readChanges('## Added\n\nsome prose\n', 'a.md').problems.join(), /not a "- " line/);
  assert.match(readChanges('## Added\n\n- a \u2014 b\n', 'a.md').problems.join(), /ASCII/);
  assert.match(readChanges('## Added\n\n', 'a.md').problems.join(), /states no change/);
});

test('the release section holds every file\'s lines under one heading each, in order, and an older section taken in', () => {
  const draft = releaseDraft('2.0.5', 'work/x', [['a.md', ONE], ['b.md', '## Added\n\n- cpp: a tool (KWB-3).\n']], ['- **Faults named:** KWB-9.\n- an old line (KWB-9)']);
  assert.equal(draft, ['## 2.0.5 (unreleased: work/x)', '', '### Added', '', '- base: a new hook (KWB-1).', '- cpp: a tool (KWB-3).', '',
    '### Changed', '', '- an old line (KWB-9)', '', '### Fixed', '', '- base: a false refusal is gone (KWB-2).', ''].join('\n'));
  assert.match(notesFor(draft, '2.0.5'), /^### Added/, 'the release reads its notes from it');
  assert.throws(() => releaseDraft('2.0.5', 'b', [], []), /states no change/);
  assert.throws(() => releaseDraft('2.0.5', 'b', [['bad.md', '## Added\n\nprose\n']], []), /bad\.md/);
});

test('the README block is the last five dated releases, one line a change; an unreleased section is not shown', () => {
  const section = (v: string, date: string): string => `## ${v} (${date})\n\n### Added\n\n- line of ${v}\n`;
  const log = ['# Changelog\n', section('1.0.7', 'unreleased: b'), ...[6, 5, 4, 3, 2, 1].map((n) => section(`1.0.${n}`, '2026-01-01'))].join('\n');
  const block = readmeChangelog(log);
  assert.match(block, /\*\*1\.0\.6\*\* \(2026-01-01\)\n\n- Added: line of 1\.0\.6/);
  assert.match(block, /line of 1\.0\.2/);
  assert.doesNotMatch(block, /1\.0\.7|line of 1\.0\.1/);
});

test('a README whose changelog block differs from the CHANGELOG is named', () => {
  const root = scratchDir('changelog-drift-');
  put(join(root, 'CHANGELOG.md'), '# Changelog\n\n## 1.0.1 (2026-01-01)\n\n### Fixed\n\n- the fix\n');
  put(join(root, 'README.md'), '# x\n\n<!-- generated:changelog:start -->\nstale\n<!-- generated:changelog:end -->\n');
  assert.match(readmeDrift(root).join(), /README\.md's changelog is not what CHANGELOG\.md holds/);
  put(join(root, 'README.md'), `# x\n\n<!-- generated:changelog:start -->\n${readmeChangelog(readText(join(root, 'CHANGELOG.md')) ?? '')}\n<!-- generated:changelog:end -->\n`);
  assert.deepEqual(readmeDrift(root), []);
});

test('the kit\'s own README shows its CHANGELOG, and links the whole of it', () => {
  assert.deepEqual(readmeDrift(KIT), []);
  const readme = readText(join(KIT, 'README.md')) ?? '';
  assert.match(readme, /## Changelog\n[\s\S]*<!-- generated:changelog:start -->[\s\S]*blob\/main\/CHANGELOG\.md/);
  assert.match(readme, /\[Changelog\]\(#changelog\)/);
});

test('a branch that states no change is refused, unless its section is already written', () => {
  const trunk = '# Changelog\n\n## 1.0.0 (2026-01-01)\n\n- a\n';
  assert.equal(unstated([], trunk, trunk), 'this branch states no change');
  assert.equal(unstated(['docs/changes/x.md'], trunk, trunk), '');
  assert.equal(unstated([], `## 1.0.1 (unreleased: x)\n\n- b\n\n${trunk}`, trunk), '');
});

test('what a branch states is what it added under docs/changes, never what main already held', () => {
  const root = scratchDir('changelog-git-');
  const git = (...args: string[]): void => { assert.equal(gitRun(['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: root, env: process.env }).ok, true, args.join(' ')); };
  put(join(root, 'docs/changes/old.md'), ONE);
  git('init', '-q', '-b', 'main');
  git('add', '--', 'docs/changes/old.md');
  git('commit', '-q', '-m', 'main');
  git('checkout', '-q', '-b', 'work/x');
  git('commit', '-q', '--allow-empty', '-m', 'work');
  assert.deepEqual(statedBy(root, 'main', process.env), []);
  put(join(root, 'docs/changes/new.md'), ONE);
  git('add', '--', 'docs/changes/new.md');
  git('commit', '-q', '-m', 'state');
  assert.deepEqual(statedBy(root, 'main', process.env), ['docs/changes/new.md']);
  assert.deepEqual(changesFiles(root), ['docs/changes/new.md', 'docs/changes/old.md']);
});
