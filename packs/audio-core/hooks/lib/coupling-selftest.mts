// The selftests of coupling-gate and of the coupling tool: a real repo with a map, a trunk and a branch; each law gets the right
// case and the planted wrong one (KWB-572).
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { put, readText } from './files.mts';
import { toJson } from './json.mts';
import { commitFiles, git, runHook, scratchProject, snapshot, verdicts, writeOf, writtenSince } from './selftest.mts';
import { chartsOf } from './couplings-chart.mts';
import type { Couplings, Row } from './couplings.mts';

const LAYOUT = { folders: { app: { path: 'src/app' }, design: { path: 'design' }, docs: { path: 'docs' } } };
const row = (element: string, kind: string, over: Partial<Row> = {}): Row => ({ element, kind, area: 'free-eg', code: ['src/app/Page.cpp'],
  source: 'the code', events: { 'on-patch-load': 'follows' }, none: 'a leaf', ...over });
const { none: _leaf, ...DEST } = row('dest', 'select', { resets: [{ target: 'scene', override: 'd-40' }] });
export const MAP: Couplings = { version: 1, census: 'design/census.json', couplings: [DEST, row('scene', 'switch')] };
const CENSUS = { moves: [{ element: 'dest', changed: ['scene'] }, { element: 'scene', changed: [] }] };
const PAGE = 'void f() {\n  int x = dest.getSelectedId();\n  scene.setState(0);\n}\n';

const project = (map: Couplings = MAP): string => scratchProject({ 'src/app/Page.cpp': PAGE, 'design/couplings.json': toJson(map),
  'design/census.json': toJson(CENSUS), ...Object.fromEntries(chartsOf(map)), '.gitignore': '.claude/hooks.log\n.claude/logs/\n',
  'CMakeLists.txt': 'execute_process(COMMAND node .claude/tools/coupling.mjs gen)\n' }, LAYOUT);

export function selftest(hook: string): number {
  const dir = project();
  const at = (rel: string): string => join(dir, rel);
  const fire = (payload: unknown): { status: number | null; stdout: string } => runHook(hook, dir, payload);
  const run = (command: string): number | null => fire({ tool_name: 'Bash', tool_input: { command }, cwd: dir }).status;
  git(dir, 'init', '-q', '-b', 'main');
  commitFiles(dir, 'base', {});
  const chart = readText(at('docs/couplings/free-eg.mmd')) ?? '';
  const before = snapshot(dir);
  const told = fire(writeOf(at('src/app/Page.cpp'), `${PAGE}// dest moved\n`));
  const rows: [string, number | string | boolean | null, number | string | boolean][] = [
    ['a new select with no row', fire(writeOf(at('src/app/New.h'), 'juce::ComboBox shape;\n')).status, 2],
    ['a new lamp class with no row', fire(writeOf(at('src/app/New.h'), 'class ClipLamp { };\n')).status, 2],
    ['a new element that has its row', fire(writeOf(at('src/app/New.h'), 'juce::ComboBox dest;\n')).status, 0],
    ['code with no element', fire(writeOf(at('src/app/New.h'), 'int gain;\n')).status, 0],
    ['a chart edited by hand', fire(writeOf(at('docs/couplings/free-eg.mmd'), `${chart}n0 --> n1\n`)).status, 2],
    ['a chart written as the map draws it', fire(writeOf(at('docs/couplings/free-eg.mmd'), chart)).status, 0],
    ['an edit of a mapped element is told its trace', told.status === 0 && told.stdout.includes('dest resets scene') && told.stdout.includes('couplings: checked dest, scene'), true],
    ['a judge writes no file', writtenSince(dir, before).join(','), ''],
  ];
  git(dir, 'switch', '-q', '-c', 'work/a');
  commitFiles(dir, 'change', { 'src/app/Page.cpp': PAGE.replace('getSelectedId', 'getSelectedItemIndex') });
  rows.push(['step finish with nothing cited', run('python3 tools/step.py finish'), 2]);
  rows.push(['its words inside a search end no step', run('grep -rn "step finish" docs'), 0]);
  commitFiles(dir, 'note', { 'build.md': 'making: x; couplings: checked dest\n' });
  git(dir, 'switch', '-q', 'main');
  rows.push(['a landing that cites the element and not its partner', run('git merge --ff-only work/a'), 2]);
  git(dir, 'switch', '-q', 'work/a');
  commitFiles(dir, 'note', { 'build.md': 'making: x; couplings: checked dest, scene\n' });
  rows.push(['step finish with all cited', run('python3 tools/step.py finish'), 0]);
  git(dir, 'switch', '-q', 'main');
  rows.push(['a landing with all cited', run('git merge --ff-only work/a'), 0]);
  git(dir, 'switch', '-q', 'work/a');
  commitFiles(dir, 'unwired', { 'CMakeLists.txt': 'project(x)\n' });
  git(dir, 'switch', '-q', 'main');
  rows.push(['a landing whose suite does not run the check', run('git merge --ff-only work/a'), 2]);
  return verdicts('coupling-gate', rows);
}

export function toolSelftest(tool: string): number {
  const check = (dir: string): number | null => spawnSync(process.execPath, [tool, 'check', '--dir', dir], { encoding: 'utf8' }).status;
  const planted = (map: Couplings, files: Record<string, string> = {}): number | null => {
    const dir = project(map);
    for (const [rel, text] of Object.entries(files)) put(join(dir, rel), text);
    return check(dir);
  };
  const stale = `${[...chartsOf(MAP).values()][0]}  n9 --> n0\n`;
  return verdicts('coupling', [
    ['a whole map is green', planted(MAP), 0],
    ['no map', check(scratchProject({}, LAYOUT)), 1],
    ['a stale chart', planted(MAP, { 'docs/couplings/free-eg.mmd': stale }), 1],
    ['a row that says nothing', planted({ ...MAP, couplings: [DEST, row('scene', 'switch', { none: '' })] }), 1],
    ['a row with no patch-load law', planted({ ...MAP, couplings: [DEST, row('scene', 'switch', { events: {} })] }), 1],
    ['a target with no row', planted({ ...MAP, census: 'none: no gate yet', couplings: [DEST] }), 1],
    ['the census saw a change the map lacks', planted(MAP, { 'design/census.json': toJson({ moves: [...CENSUS.moves, { element: 'scene', changed: ['dest'] }] }) }), 1],
    ['a candidate not reviewed', planted({ ...MAP, candidates: [{ from: 'scene', to: 'dest', by: 'static' }] }), 1],
  ]);
}
