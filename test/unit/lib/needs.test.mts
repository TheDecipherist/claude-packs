// The pack needs catalog and its detector: every pack states true/false tests, the catalog in base is what the pack.json files say, a
// project's files call for a pack, a decline is remembered, and a gate added mid-project is said until its first report exists.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { CATALOG_FILE, catalogText } from '../../../scripts/needs-catalog.mts';
import { declineCommand } from '../../../lib/decline.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { CATALOG } from '../../../packs/base/hooks/lib/needs-catalog.mts';
import { asked, demanded, projectOf, waiting } from '../../../packs/base/hooks/lib/needs.mts';
import { git } from '../../kit-cli.mts';

function project(files: Record<string, string>, configuration: string, packs: string[] = []): string {
  const dir = scratchDir('needs-');
  put(`${dir}/.claude/layout.json`, JSON.stringify({ configuration }));
  put(`${dir}/.claude/claude-packs.lock.json`, JSON.stringify({ packs }));
  for (const [rel, text] of Object.entries(files)) put(`${dir}/${rel}`, text);
  git(dir, 'init', '-q');
  git(dir, 'add', '.');
  return dir;
}

const names = (dir: string): string[] => demanded(projectOf(dir, CATALOG), CATALOG).map((n) => n.pack).sort();

test('every pack states a test, and the catalog in base is what the pack.json files say', () => {
  const packs = readdirSync(new URL('../../../packs', import.meta.url), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  assert.deepEqual(packs.filter((p) => !CATALOG.packs[p]), []);
  assert.equal(readFileSync(CATALOG_FILE, 'utf8'), catalogText(), 'run node scripts/needs-catalog.mts');
});

test('a file, what a file holds and a layout fact call for a pack; words only ask; an installed pack is not said', () => {
  const dir = project({ 'src/a.py': 'x\n', 'package.json': '{"dependencies":{"mongodb":"1"}}\n' }, 'node', ['js-ts']);
  assert.deepEqual(names(dir), ['mongo', 'python'].filter((p) => CATALOG.packs[p]?.fits.includes('node')).sort());
  const synth = project({ 'CMakeLists.txt': 'juce_add_plugin(x IS_SYNTH TRUE)\n' }, 'synth-creator');
  assert.ok(names(synth).includes('audio-core'));
  const quiet = project({ 'README.md': '# x\n' }, 'node');
  assert.deepEqual(names(quiet), []);
  assert.deepEqual(asked(projectOf(quiet, CATALOG), CATALOG, 'keep it in MongoDB').map((n) => n.pack), ['mongo']);
});

test('a declined pack is not said again; a decline without a reason is refused', () => {
  const dir = project({ 'src/a.py': 'x\n' }, 'node');
  assert.ok(names(dir).includes('python'));
  assert.equal(declineCommand(dir, 'python', '', () => {}), 2);
  assert.equal(declineCommand(dir, 'python', 'one throwaway script', () => {}), 0);
  assert.ok(!names(dir).includes('python'));
});

test('an installed gate with no first report is said until the report exists', () => {
  const dir = project({ '.claude/hooks/census-first.mjs': '\n' }, 'synth-creator', ['audio-core']);
  const said = (): string[] => waiting(projectOf(dir, CATALOG), CATALOG);
  assert.deepEqual(said(), ['audio-core: census-first waits for its first report (docs/editor/census.md)']);
  put(`${dir}/docs/editor/census.md`, '# census\n');
  assert.deepEqual(said(), []);
});
