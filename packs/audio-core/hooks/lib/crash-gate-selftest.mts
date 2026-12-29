// crash-gate's selftest: a real plug-in repo with a trunk and branches. The landing is refused with no report, a stale one, a case
// whose plant was never seen red, a missing duplicate case and a silent pluginval; it passes with a fresh full report; a release
// is judged on HEAD; docs-only branches and a project that builds no plug-in are left alone (KWB-570).
import { toJson } from './json.mts';
import { CASES } from './crash-report.mts';
import { commitFiles, git, runHook, scratchProject, verdicts } from './selftest.mts';

const LAYOUT = { folders: { audio: { path: 'src/audio' }, app: { path: 'src/app' } } };
const REPORT = 'build/evidence/crash.json';

export function selftest(hook: string): number {
  const dir = scratchProject({ 'CMakeLists.txt': 'juce_add_plugin(Synth)\n', 'src/audio/Voices.cpp': 'v1\n', 'docs/a.md': 'a\n' }, LAYOUT);
  const commit = (msg: string, files: Record<string, string>): void => commitFiles(dir, msg, files);
  const key = (): string => runHook(hook, dir, null, ['--key']).stdout.trim();
  const cases = (): Record<string, object> => Object.fromEntries(CASES.map((c) => [c, { verdict: 'pass', plant: 'red' }]));
  const report = (over: object = {}): string => toJson({ code: key(), verdict: 'pass', sanitizers: ['address', 'undefined'], hardened: true,
    cases: cases(), pluginval: { verdict: 'pass', strictness: 10 }, ...over });
  const run = (command: string): { status: number | null; stderr: string } =>
    runHook(hook, dir, { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command }, cwd: dir });
  const land = (branch: string): number | null => run(`git merge --ff-only ${branch}`).status;
  const branch = (name: string, from: string, files: Record<string, string>): void => {
    git(dir, 'switch', '-q', '-c', name, from);
    commit(name, files);
  };
  git(dir, 'init', '-q', '-b', 'main');
  commit('base', {});
  branch('work/docs', 'main', { 'docs/a.md': 'b\n' });
  branch('work/voices', 'main', { 'src/audio/Voices.cpp': 'v2\n' });
  git(dir, 'switch', '-q', '-c', 'work/pass');
  commit('report', { [REPORT]: report() });
  branch('work/stale', 'work/pass', { 'src/audio/Voices.cpp': 'v3\n' });
  const { duplicate: _left, ...noDuplicate } = cases();
  const faults: [string, object][] = [
    ['a case whose plant was never seen red', { cases: { ...cases(), reload: { verdict: 'pass' } } }],
    ['no duplicate case', { cases: noDuplicate }],
    ['the duplicate case waived', { cases: { ...cases(), duplicate: { none: '[deferred] later' } } }],
    ['no sanitizers', { sanitizers: [] }],
    ['no pluginval entry', { pluginval: undefined }],
  ];
  faults.forEach(([, over], i) => { git(dir, 'switch', '-q', '-c', `work/f${i}`, 'work/voices'); commit('fault', { [REPORT]: report(over) }); });
  git(dir, 'switch', '-q', '-c', 'work/no-pluginval', 'work/voices');
  commit('report', { [REPORT]: report({ pluginval: { verdict: 'missing', why: 'not installed' } }) });
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'main');
  git(dir, 'switch', '-q', 'main');
  const rows: [string, number | null, number][] = [
    ['a changed plug-in branch with no report', land('work/voices'), 2],
    ['a fresh full report', land('work/pass'), 0],
    ['a stale report', land('work/stale'), 2],
    ...faults.map(([label], i): [string, number | null, number] => [label, land(`work/f${i}`), 2]),
    ['pluginval missing, and said why', land('work/no-pluginval'), 0],
    ['a docs-only branch', land('work/docs'), 0],
    ['a version tag with no report on HEAD', run('git tag -a v1.0.0 -m "one"').status, 2],
    ['a GitHub release with no report', run('GH_TOKEN=$T gh release create v1.0.0').status, 2],
    ['listing tags is no release', run('git tag -l v1*').status, 0],
  ];
  git(dir, 'switch', '-q', 'work/pass');
  rows.push(['a version tag on a proved HEAD', run('git tag v1.0.0').status, 0]);
  git(dir, 'switch', '-q', 'main');
  commit('no plug-in', { 'CMakeLists.txt': 'add_executable(tool a.cpp)\n' });
  rows.push(['a project that builds no plug-in releases freely', run('git tag v1.0.0').status, 0]);
  return verdicts('crash-gate', rows);
}
