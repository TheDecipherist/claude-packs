// KWB-587 (vsynthgt KF-1830): `update` added seven files and printed no list, so the commit took only the tracked changes and the
// trunk held hooks importing files it lacked. KWB-588 (KF-1831): run in a worktree, it wrote the main checkout's files.
// Planted: an install committed without one hook lib (as an older kit's was), updated; the printed `git add` is run as it stands.
import { unlinkSync } from 'node:fs';
import { CLI, assert, cli, execFileSync, existsSync, git, join, put, readFileSync, run, spawnSync, test } from '../kit-cli.mts';
import { fixture } from '../fixtures/installs.mts';

const LIB = '.claude/hooks/lib/verdict.mjs';

/** A compiled project with the base pack installed and committed. */
function project(): string {
  const dir = fixture('base');
  put(join(dir, 'CMakeLists.txt'), 'project(p)\n');
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'installed');
  return dir;
}

/** The install as an older kit left it: no lib file, in git or in the lock. */
function older(dir: string): void {
  const file = join(dir, '.claude/claude-packs.lock.json');
  const lock = JSON.parse(readFileSync(file, 'utf8')) as { files: Record<string, string> };
  delete lock.files[LIB];
  put(file, JSON.stringify(lock));
  git(dir, 'rm', '-q', '--cached', LIB);
  unlinkSync(join(dir, LIB));
  git(dir, 'add', '.claude/claude-packs.lock.json');
  git(dir, 'commit', '-q', '-m', 'older');
}

const addLine = (said: string): string => /^ {2}(git add -- .*)$/m.exec(said)?.[1] ?? '';

test('update ends with the git add of every file it wrote, and doctor fails on a committed hook importing an untracked file', () => {
  const dir = project();
  older(dir);
  const said = run(dir, 'update');
  const command = addLine(said);
  assert.ok(command.includes(LIB), `the new file is listed: ${command || said.slice(-600)}`);
  assert.ok(said.trimEnd().endsWith(command), 'it is the last thing said');
  // the KF-1830 state: the tracked changes staged, the new file left out
  git(dir, 'commit', '-q', '-a', '--allow-empty', '-m', 'update');
  const red = cli(dir, 'doctor');
  assert.equal(red.status, 1);
  assert.match(red.stdout, /is in git and imports \.claude\/hooks\/lib\/verdict\.mjs, which git does not track/);
  // a second run still names what an earlier one left untracked, and the command as printed takes it
  const again = addLine(run(dir, 'update'));
  assert.ok(again.includes(LIB), again);
  execFileSync('sh', ['-c', again], { cwd: dir });
  assert.equal(git(dir, 'ls-files', '--others', '--exclude-standard', '--', '.claude/hooks').trim(), '');
  assert.doesNotMatch(cli(dir, 'doctor').stdout, /which git does not track/);
});

test('update in a worktree writes the worktree, and leaves every file of the main checkout as it was', () => {
  const dir = project();
  const layout = join(dir, '.claude/layout.json');
  const bare = JSON.parse(readFileSync(layout, 'utf8')) as { guards?: { git?: Record<string, unknown> } };
  delete bare.guards?.git?.['baseWorktree'];
  put(layout, `${JSON.stringify(bare, null, 2)}\n`);
  git(dir, 'commit', '-q', '-a', '--allow-empty', '-m', 'no base named');
  const tree = join(dir, '.claude/worktrees/kit');
  git(dir, 'worktree', 'add', '-q', tree, '-b', 'work/kit', 'main');
  const main = readFileSync(layout, 'utf8');
  const r = spawnSync('node', [CLI, 'update'], { cwd: tree, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(readFileSync(layout, 'utf8'), main);
  assert.equal(git(dir, 'status', '--porcelain', '--untracked-files=no').trim(), '', 'the main checkout is clean');
  assert.match(readFileSync(join(tree, '.claude/layout.json'), 'utf8'), /"baseWorktree": "base"/);
  assert.match(addLine(r.stdout), /\.claude\/layout\.json/);
  assert.ok(existsSync(join(dir, '.claude/worktrees/base')), 'the base worktree is still made');
});
