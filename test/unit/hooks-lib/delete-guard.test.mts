// KWB-586: a cleanup deleted the build folders of 24 idle worktrees. Every delete form of the base worktree or a kept build folder is
// refused with the warning, an unrelated delete passes, and the user's own words allow it. KWB-585: a new worktree asked for by git or
// a brief is met with the idle built one. The base is made by the kit, and prune-builds keeps the pool.
import assert from 'node:assert/strict';
import { chmodSync, existsSync, readFileSync, realpathSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ensureBase } from '../../../lib/kit-base.mts';
import { pruneBuilds } from '../../../lib/kit-prune.mts';
import { askedToDelete, judgeDelete } from '../../../packs/base/hooks/lib/delete-guard.mts';
import { put } from '../../../packs/base/hooks/lib/files.mts';
import { survey } from '../../../packs/base/hooks/lib/idle-worktree.mts';
import { reusePool } from '../../../packs/base/hooks/lib/reuse-pool.mts';
import { worktreeAdvice } from '../../../packs/base/hooks/lib/worktree-advice.mts';
import { git, projectWith } from '../../kit-cli.mts';

const LAYOUT = JSON.stringify({ folders: {}, guards: { disk: { keepBuilt: 1 } } });

/** A compiled project with its base, and two landed built worktrees, `old` built before `new`. */
function project(): { dir: string; base: string } {
  const dir = realpathSync(projectWith({ '.claude/layout.json': LAYOUT, '.gitignore': 'out/\n.claude/worktrees/\n', 'CMakeLists.txt': 'project(p)\n' }, 'pool-'));
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '.claude/layout.json', '.gitignore', 'CMakeLists.txt');
  git(dir, 'commit', '-q', '-m', 'one');
  git(dir, 'init', '-q', '--bare', '-b', 'main', `${dir}.hub.git`);
  git(dir, 'remote', 'add', 'origin', `${dir}.hub.git`);
  git(dir, 'push', '-q', 'origin', 'main');
  const base = ensureBase(dir, () => {});
  assert.ok(base);
  for (const name of ['old', 'new']) {
    git(dir, 'worktree', 'add', '-q', join(dir, '.claude/worktrees', name), '-b', `work/${name}`, 'main');
    git(join(dir, '.claude/worktrees', name), 'commit', '-q', '--allow-empty', '-m', name);
    git(join(dir, '.claude/worktrees', name), 'push', '-q', 'origin', `work/${name}`);
  }
  git(dir, 'merge', '-q', '-m', 'land', 'work/old', 'work/new');
  git(dir, 'push', '-q', 'origin', 'main');
  for (const [name, at] of [['base', 500], ['old', 1000], ['new', 2000]] as const) {
    const out = join(dir, '.claude/worktrees', name, 'out/dev');
    put(join(out, 'build.ninja'), '');
    put(join(out, 'CMakeCache.txt'), '');
    put(join(out, 'CMakeFiles/a.o'), 'o');
    utimesSync(join(out, 'build.ninja'), at, at);
  }
  return { dir, base };
}

test('the kit makes the base on the trunk and records it; the base is never switched; the pool is the base and the newest', () => {
  const { dir, base } = project();
  assert.equal(JSON.parse(readFileSync(join(dir, '.claude/layout.json'), 'utf8')).guards.git.baseWorktree, 'base');
  assert.equal(ensureBase(dir, () => assert.fail('a second base')), base);
  assert.deepEqual(reusePool(dir).map((w) => [w.tree.split('/').pop(), w.kept]), [['new', true], ['old', false], ['base', true]]);
  const why = new Map([...survey(dir, { env: process.env, processes: { rows: [], cwds: new Map() } })].map((s) => [s.tree, s.why]));
  assert.equal(why.get(base), 'it is the base worktree, which stays on the trunk');
});

test('every delete form of the base or a kept build folder is refused with the warning; others pass', () => {
  const { dir } = project();
  const judge = (command: string, prompt = '') => judgeDelete(command, { root: dir, cwd: dir, home: undefined }, () => prompt, process.env);
  for (const command of [
    'rm -rf .claude/worktrees/base', 'rm -rf .claude/worktrees/base/out', 'rm -rf .claude/worktrees/base/out/dev/CMakeFiles',
    'rm -rf .claude/worktrees', 'rm -rf .claude/worktrees/*/out/dev/CMakeFiles', 'cd .claude/worktrees/new && rm -r out',
    'git worktree remove --force .claude/worktrees/base', 'git worktree remove .claude/worktrees/new',
    'find .claude/worktrees -name "*.o" -delete', 'ninja -C .claude/worktrees/base/out/dev -t clean',
    'cmake --build .claude/worktrees/base/out/dev --target clean', 'git -C .claude/worktrees/base clean -xdf',
    'mv .claude/worktrees/base ../x', `python3 -c "import shutil; shutil.rmtree('.claude/worktrees/base')"`,
  ]) {
    const said = judge(command);
    assert.match(said ?? '', /makes every build start over from nothing/, command);
    assert.match(said ?? '', /oldest first/, command);
  }
  for (const command of ['rm -rf .claude/worktrees/old/out', 'git worktree remove .claude/worktrees/old', 'rm -rf .claude/worktrees/base-notes',
    'rm out.txt', 'cmake --build .claude/worktrees/base/out/dev', 'git worktree prune', 'ls .claude/worktrees/base']) {
    assert.equal(judge(command), null, command);
  }
  assert.equal(judge('rm -rf .claude/worktrees/base', 'Yes, delete the base worktree.'), null);
  assert.equal(askedToDelete('should we delete the base worktree?'), false);
  assert.equal(askedToDelete('clean up, but never remove the base worktree'), false);
});

test('text written to a file is no delete, and what a shell or a program runs still is (KWB-599)', () => {
  const { dir } = project();
  const judge = (command: string) => judgeDelete(command, { root: dir, cwd: join(dir, '.claude/worktrees/new'), home: undefined }, () => '', process.env);
  for (const command of [
    `cd /tmp && cat > a.mts <<'EOF'\nimport { rmSync } from 'node:fs';\nrmSync(join(dir, 'out'));\nconst at = 'build';\nEOF`,
    "cat > clean.sh <<'EOF'\nrm -rf out\nEOF", "tee notes.md <<'EOF'\ngit worktree remove .\nEOF",
    'echo "then; rm -rf out" > notes.md', "printf 'rm -rf out\\n' >> notes.md", "git commit -m 'x\nrm -rf out'", '# rm -rf out',
    `python3 - <<'EOF'\nopen('a.mts', 'w').write(\"\"\"rmSync('build')\n\"\"\")\nEOF`,
    `node -e "require('fs').writeFileSync('a.mjs', \\"rmSync('out')\\")"`,
  ]) assert.equal(judge(command), null, command);
  for (const command of [
    'rm -rf out', "bash <<'EOF'\nrm -rf out\nEOF", "cat <<'EOF' | sh\nrm -rf out\nEOF", "bash -c 'rm -rf out'",
    "python3 - <<'EOF'\nimport shutil\nfor d in ['out']:\n    shutil.rmtree(d)\nEOF", `node -e "require('fs').rmSync('out', { recursive: true })"`,
    'echo "$(rm -rf out)"', 'if [ -d out ]; then /bin/rm -rf out; fi',
  ]) assert.match(judge(command) ?? '', /would delete or empty/, command);
});

test('a worktree asked for by git or by a brief is met with the idle built one', () => {
  const { dir } = project();
  const advise = (tool_name: string, tool_input: Record<string, unknown>) => worktreeAdvice({ tool_name, tool_input }, dir, dir, process.env);
  assert.match(advise('Bash', { command: 'git worktree add .claude/worktrees/x -b x' }) ?? '', /\.claude\/worktrees\/(old|new) is idle/);
  assert.match(advise('Agent', { prompt: 'Work in a new worktree.' }) ?? '', /is idle/);
  assert.equal(advise('Agent', { prompt: 'Read the manual.' }), null);
  assert.equal(advise('Bash', { command: 'git worktree list' }), null);
});

test('prune-builds keeps the pool, and clears nothing while the compiler cache is nearly full', () => {
  const { dir } = project();
  const said: string[] = [];
  const full = () => ({ used: 10e9, max: 10e9, cleanups: 3, dir: '' });
  assert.equal(pruneBuilds(dir, {}, false, (l) => said.push(l), false, full), 1);
  assert.equal(existsSync(join(dir, '.claude/worktrees/old/out/dev')), true);
  assert.match(said.join('\n'), /Raise it first/);
  assert.equal(pruneBuilds(dir, {}, false, (l) => said.push(l), false, () => null), 0);
  assert.equal(existsSync(join(dir, '.claude/worktrees/old/out/dev')), false);
  assert.equal(existsSync(join(dir, '.claude/worktrees/new/out/dev')), true);
  assert.equal(existsSync(join(dir, '.claude/worktrees/base/out/dev')), true);
});

test('KWB-650: scratch and a test\'s output folder inside a kept worktree may go; the build itself may not', () => {
  const { dir, base } = project();
  put(join(base, 'out/scratch/lib-copy/build.ninja'), '');
  put(join(base, 'out/scratch/lib-copy/a.o'), 'o');
  put(join(base, 'out/dev/editor-reach/shot.png'), 'p');
  put(join(base, 'out/dev/bin/tool'), 'x');
  chmodSync(join(base, 'out/dev/bin/tool'), 0o755);
  put(join(base, 'out/dev/fixtures/kept.txt'), 'k');
  git(base, 'add', '-f', 'out/dev/fixtures/kept.txt');
  const judge = (command: string) => judgeDelete(command, { root: dir, cwd: base, home: undefined }, () => '', process.env);
  for (const command of [
    'rm -rf out/scratch/lib-copy', `rm -rf ${base}/out/scratch/lib-copy out/scratch/patch.py`, 'rm -rf out/scratch',
    'rm -rf out/dev/editor-reach; echo done', 'rm out/dev/editor-reach/shot.png',
  ]) assert.equal(judge(command), null, command);
  for (const command of [
    'rm -rf out', 'rm -rf out/dev', 'rm -rf out/dev/CMakeFiles', 'rm -rf out/dev/*', 'rm out/dev/CMakeCache.txt',
    'rm -rf out/dev/bin', 'rm -rf out/dev/fixtures', 'rm -rf .', 'rm -rf out/scratch/../dev',
  ]) assert.match(judge(command) ?? '', /would delete or empty/, command);
});
