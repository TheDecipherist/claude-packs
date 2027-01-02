// KWB-464: small changes to the kit reach few tests. A copy of the kit in a temp repo takes each scratch change, and the picker's
// dry run (`test-changed.mjs --dry-run --base HEAD`) is read for how many of the suite's test files it chooses: a version bump and a
// CHANGELOG edit choose none, one rule or one hook with its test (and the files a release regenerates beside it) under 5%, and the
// safety cases (a dependency, a lock's dependency, a module of the hooks lib) choose wide, each with its reason printed.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildIsStale } from '../../scripts/stale-build.mts';
import { git } from '../kit-cli.mts';

const KIT = fileURLToPath(new URL('../..', import.meta.url));
// CLAUDE_PACKS_TC_SCRIPT runs another picker (an older release's) on the same scratch changes, for the before numbers
const SCRIPT = process.env['CLAUDE_PACKS_TC_SCRIPT'] ?? join(KIT, 'scripts/test-changed.mjs');

const copy = mkdtempSync(join(tmpdir(), 'tc-reach-'));
const files = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: KIT, encoding: 'utf8' }).stdout.split('\n').filter((f) => f && !f.startsWith('.claude/worktrees/'));
for (const f of files) { try { mkdirSync(dirname(join(copy, f)), { recursive: true }); cpSync(join(KIT, f), join(copy, f)); } catch { /* a file deleted in the working tree */ } }
symlinkSync(join(KIT, 'node_modules'), join(copy, 'node_modules'));
git(copy, 'init', '-q', '-b', 'main');
git(copy, 'add', '-A');
git(copy, 'commit', '-q', '-m', 'the kit');

const read = (f: string): string => readFileSync(join(copy, f), 'utf8');

/** Apply the changes (path to new text), read the dry run, then put every file back. */
function pick(changes: Record<string, string>): { chosen: number; total: number; out: string } {
  const was = Object.keys(changes).map((f) => [f, (() => { try { return read(f); } catch { return null; } })()] as const);
  for (const [f, text] of Object.entries(changes)) { mkdirSync(dirname(join(copy, f)), { recursive: true }); writeFileSync(join(copy, f), text); }
  try {
    const r = spawnSync(process.execPath, [SCRIPT, '--root', copy, '--base', 'HEAD', '--dry-run'], { encoding: 'utf8' });
    const m = /chose (\d+) of (\d+) test files/.exec(r.stdout);
    assert.ok(m, r.stdout + r.stderr);
    console.log(`reach: ${Object.keys(changes).filter((f) => !/^(README|site|docs|planner|CHANGELOG|packs\/manifest|test\/fixtures)/.test(f)).join(' ')}: ${m[1]} of ${m[2]} test files`);
    return { chosen: Number(m[1]), total: Number(m[2]), out: r.stdout };
  } finally { for (const [f, text] of was) { if (text === null) rmSync(join(copy, f)); else writeFileSync(join(copy, f), text); } }
}

/** What a release regenerates beside a small addition: the README, the site, the manifests, the pin, the notes, the version table. */
const regenerated = (): Record<string, string> => Object.fromEntries(
  ['README.md', 'site/index.html', 'docs/rules-without-checks.md', 'docs/versions.md', 'planner/README.md', 'CHANGELOG.md', 'packs/manifest-2.0.0.json', 'test/fixtures/noop/pinned-manifest.json']
    .map((f) => [f, `${read(f)}\n`]));
const bump = (json: string): string => json.replace(/("version": ")[^"]+/, '$19.9.9');
const PACK_TEST = "import { test } from 'node:test';\ntest('scratch', () => {});\n";

test('a version bump of package.json and its lock chooses no test file', () => {
  const lock = bump(read('package-lock.json')).replace(/("packages": \{\s*"": \{\s*"name": "[^"]+",\s*"version": ")[^"]+/, '$19.9.9');
  const r = pick({ 'package.json': bump(read('package.json')), 'package-lock.json': lock });
  assert.equal(r.chosen, 0, r.out);
  assert.match(r.out, /package\.json: reaches no test: .*only fields that run nothing/);
});

test('a CHANGELOG-only change chooses no test file', () => {
  const r = pick({ 'CHANGELOG.md': `${read('CHANGELOG.md')}\n## 9.9.9\n\nsomething\n` });
  assert.equal(r.chosen, 0, r.out);
});

test('a new rule with its generated files chooses under 5% of the suite', () => {
  const r = pick({ 'packs/base/rules/scratch-reach.md': '# concepts: any\n# A scratch rule\n\n<constraints>\nAlways do:\n- Say it once.\n</constraints>\n', 'package.json': bump(read('package.json')), ...regenerated() });
  assert.ok(r.chosen > 0 && r.chosen < r.total * 0.05, `${r.chosen} of ${r.total}\n${r.out}`);
});

test('a new hook with its test and its pack.json row chooses under 5% of the suite', () => {
  const pack = read('packs/base/pack.json').replace('"hooks/lib/rules-held.mts": [', '"hooks/scratch-reach.mts": ["test/hooks/base/scratch-reach.test.mts"],\n    "hooks/lib/rules-held.mts": [');
  assert.notEqual(pack, read('packs/base/pack.json'), 'the scratch row went in');
  const r = pick({ 'packs/base/hooks/scratch-reach.mts': '// a scratch hook\nexport const scratch = 1;\n', 'test/hooks/base/scratch-reach.test.mts': PACK_TEST, 'packs/base/pack.json': pack, 'package.json': bump(read('package.json')), ...regenerated() });
  assert.ok(r.chosen > 0 && r.chosen < r.total * 0.05, `${r.chosen} of ${r.total}\n${r.out}`);
});

// KWB-648: a hook added with no line on the hooks page shipped, because the test that lists every hook was not chosen. Only the
// packs' own hooks are on that list, so the hook planted here is not base's.
test('a new, renamed or newly registered pack hook chooses the tests that list every hook', () => {
  const listing = ['test/kit-docs.test.mts', 'test/unit/lib/hook-matchers.test.mts'];
  const at = 'packs/synth-creator/hooks/scratch-reach.mts';
  const added = pick({ [at]: '// a scratch hook\nexport const scratch = 1;\n' });
  const json = 'packs/synth-creator/pack.json';
  const registered = pick({ [json]: `${read(json)}\n` });
  for (const t of listing) for (const r of [added, registered]) assert.ok(r.out.includes(`  ${t}\n`), `${t}\n${r.out}`);
  assert.ok(added.chosen < added.total * 0.05, added.out);
});

test('a new script in package.json chooses the tests of the script it names, an unnamed one every test', () => {
  const add = (cmd: string): string => read('package.json').replace('"release": ', `"scratch": "${cmd}",\n    "release": `);
  const named = pick({ 'package.json': add('node scripts/test-changed.mjs') });
  assert.ok(named.chosen > 0 && named.chosen < named.total * 0.05, named.out);
  assert.match(named.out, /scripts scratch reach the tests of scripts\/test-changed\.mts/);
  const unknown = pick({ 'package.json': add('echo hi') });
  assert.equal(unknown.chosen, unknown.total, unknown.out);
  assert.match(unknown.out, /scripts\.scratch names no script file of the kit, so it is unknown and reaches every test/);
});

test('safety: a dependency change, a lock dependency change and a hooks-lib change choose wide, with the reason printed', () => {
  const dep = pick({ 'package.json': read('package.json').replace('"yaml": "2.9.1"', '"yaml": "2.9.2"') });
  assert.equal(dep.chosen, dep.total, dep.out);
  assert.match(dep.out, /package\.json: reaches every test: package\.json: dependencies changed/);
  const lock = pick({ 'package-lock.json': read('package-lock.json').replace(/("node_modules\/yaml": \{\s*"version": ")[^"]+/, '$12.9.2') });
  assert.equal(lock.chosen, lock.total, lock.out);
  assert.match(lock.out, /package-lock\.json: reaches every test: package-lock\.json: the dependency tree changed/);
  const lib = pick({ 'packs/base/hooks/lib/project.mts': read('packs/base/hooks/lib/project.mts').replace("if (!path) return false;", "if (!path || path === '\\0') return false;") });
  assert.ok(lib.chosen > lib.total * 0.1, `a hooks-lib module every hook imports reaches wide: ${lib.chosen} of ${lib.total}`);
  assert.match(lib.out, /packs\/base\/hooks\/lib\/project\.mts/);
});

test('a new skill and a new tool with their tests and the generated files choose under 5% each', () => {
  const pack = read('packs/base/pack.json');
  const skill = pick({ 'packs/base/skills/scratch-reach/SKILL.md': '---\nname: scratch-reach\ndescription: Use when scratch.\n---\n# x\n', 'packs/base/pack.json': pack, 'package.json': bump(read('package.json')), ...regenerated() });
  assert.ok(skill.chosen < skill.total * 0.05, skill.out);
  const tool = pick({ 'packs/base/tools/scratch-reach.mts': '// a scratch tool\nexport const scratch = 1;\n', 'test/tools/base/scratch-reach.test.mts': PACK_TEST, 'packs/base/pack.json': pack.replace('"hooks/lib/rules-held.mts": [', '"tools/scratch-reach.mts": ["test/tools/base/scratch-reach.test.mts"],\n    "hooks/lib/rules-held.mts": ['), 'package.json': bump(read('package.json')), ...regenerated() });
  assert.ok(tool.chosen > 0 && tool.chosen < tool.total * 0.05, tool.out);
});

// KWB-553: the kit's own CLAUDE.md is a document the repo lint reads; a test that names "CLAUDE.md" means a fixture project's
test('an edit of the kit\'s CLAUDE.md chooses the repo lint, under 1% of the suite', () => {
  const r = pick({ 'CLAUDE.md': `${read('CLAUDE.md')}\n- a scratch note.\n` });
  assert.ok(r.chosen > 0 && r.chosen < r.total * 0.01, `${r.chosen} of ${r.total}\n${r.out}`);
  assert.doesNotMatch(r.out, /names CLAUDE\.md \(CLAUDE\.md\)/);
});

// KWB-552: a file of type declarations runs nothing (the type check holds it), and a folder a helper builds a path from imports nothing
test('a field added to the hooks lib\'s type declarations chooses under 5% of the suite', () => {
  const at = 'packs/base/hooks/lib/types.d.mts';
  const r = pick({ [at]: read(at).replace('  watchdog?: { stop?: boolean };', '  watchdog?: { stop?: boolean };\n  scratchReach?: { on?: boolean };') });
  assert.ok(r.chosen < r.total * 0.05, `${r.chosen} of ${r.total}\n${r.out}`);
});

test('a change inside one hook\'s selftest chooses under 5% of the suite, not every hook test through the rig\'s folder', () => {
  const at = 'packs/synth-creator/hooks/lib/time-guard-selftest.mts';
  const was = read(at);
  const changed = was.replace('export function selftest(hookFile: string, run: Run): number {', 'export function selftest(hookFile: string, run: Run): number {\n  const scratchReach = 1;\n  void scratchReach;');
  assert.notEqual(changed, was, 'the scratch line went in');
  const r = pick({ [at]: changed });
  assert.ok(r.chosen > 0 && r.chosen < r.total * 0.05, `${r.chosen} of ${r.total}\n${r.out}`);
  assert.doesNotMatch(r.out, /through test\/hooks\/hook-rig\.mts/);
});

// KWB-702: run.sh and PROMPT.md are names many fixtures use for files of their own; they name no file of the kit
test('a change to the work order runner chooses under 5% of the suite, never by its bare name', () => {
  const at = 'packs/base/hooks/lib/workorder/run.sh';
  const r = pick({ [at]: `${read(at)}# scratch\n` });
  assert.ok(r.chosen > 0 && r.chosen < r.total * 0.05, `${r.chosen} of ${r.total}\n${r.out}`);
  assert.doesNotMatch(r.out, /names run\.sh/);
});

// KWB-465: the kit's own install (.claude/) is rewritten by every update; tests that only name its files install into temp folders
test('a refresh of the kit\'s own install chooses under 5% of the suite, and only the tests that open it', () => {
  const tracked = (re: RegExp): string => files.find((f) => re.test(f)) ?? '';
  const own = ['.claude/claude-packs.lock.json', '.claude/settings.json', '.claude/layout.json', '.claude/hooks/hooks.json', tracked(/^\.claude\/hooks\/[\w-]+\.mjs$/), tracked(/^\.claude\/rules\/[\w-]+\.md$/), tracked(/^\.claude\/skills\/[\w-]+\/SKILL\.md$/), tracked(/^\.claude\/tools\/[\w-]+\.mjs$/)].filter(Boolean);
  assert.ok(own.length >= 6, own.join(' '));
  const r = pick(Object.fromEntries(own.map((f) => [f, `${read(f)}\n`])));
  assert.ok(r.chosen < r.total * 0.05, `${r.chosen} of ${r.total}\n${r.out}`);
  assert.doesNotMatch(r.out, /names \.claude\/hooks\/hooks\.json|names \.claude\/layout\.json|names claude-packs\.lock\.json/);
});

test('the picker refuses an emitted build older than its sources, and not one that tsc left alone because the emit did not change (KWB-465)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tc-stale-'));
  symlinkSync(join(KIT, 'node_modules'), join(dir, 'node_modules'));
  writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: { module: 'nodenext', target: 'es2023', rootDir: '.', incremental: true, tsBuildInfoFile: 'build/x.tsbuildinfo', rewriteRelativeImportExtensions: true, allowJs: false, skipLibCheck: true }, include: ['a.mts'] }));
  writeFileSync(join(dir, 'a.mts'), 'export const a: number = 1;\n');
  const env = { ...process.env };
  assert.equal(buildIsStale(dir, env), true, 'never built');
  spawnSync(process.execPath, [join(dir, 'node_modules/typescript/bin/tsc'), '-b'], { cwd: dir });
  assert.equal(buildIsStale(dir, env), false, 'built');
  writeFileSync(join(dir, 'a.mts'), 'export const a: number = 2;\n');
  assert.equal(buildIsStale(dir, env), true, 'a source changed after the build (a fast-forward)');
  spawnSync(process.execPath, [join(dir, 'node_modules/typescript/bin/tsc'), '-b'], { cwd: dir });
  writeFileSync(join(dir, 'a.mts'), 'export const a: number = 2; // a comment: the emit is the same\n');
  spawnSync(process.execPath, [join(dir, 'node_modules/typescript/bin/tsc'), '-b'], { cwd: dir });
  assert.equal(buildIsStale(dir, env), false, 'built again');
});
