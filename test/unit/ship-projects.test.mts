// The last step of `npm run ship` (KWB-455): which projects take the release, and what happens to each, judged on scratch repositories
// with a local bare remote and a stand-in `kit.mjs update`.
import { execFileSync } from 'node:child_process';
import { mkdirSync, symlinkSync } from 'node:fs';
import { assert, existsSync, join, put, readFileSync, test } from '../kit-cli.mts';
import { scratchDir } from '../../packs/base/hooks/lib/files.mts';
import { branchFor, findProjects, needsUpdate, reportLine, tokenVarFor, updateProject, updateProjects, worktreeFor } from '../../scripts/ship-projects.mts';

const git = (cwd: string, ...args: string[]): string => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' }).trim();

test('a project takes the release only when its installed kit is older', () => {
  assert.equal(needsUpdate('2.0.4', '2.0.11'), true, 'compared as numbers, not text');
  assert.equal(needsUpdate('2.0.11', '2.0.11'), false);
  assert.equal(needsUpdate('2.1.0', '2.0.11'), false);
  assert.equal(needsUpdate('', '2.0.11'), false, 'no kit named in the lock: not a kit install');
  assert.equal(needsUpdate(null, '2.0.11'), false);
});

test('the account that owns a remote names the token, and a remote that is not GitHub names none', () => {
  assert.equal(tokenVarFor('https://github.com/TheDecipherist/x.git', {}), 'PERSONAL_GITHUB_TOKEN');
  assert.equal(tokenVarFor('git@github.com:TimAtMongoDB/y.git', {}), 'MONGODB_GITHUB_TOKEN');
  assert.equal(tokenVarFor('/tmp/hub.git', {}), null);
  assert.equal(branchFor('2.0.11'), 'work/kit-2.0.11');
  assert.equal(worktreeFor('2.0.11'), '.claude/worktrees/kit-2.0.11');
  assert.match(reportLine({ project: '/p', status: 'skipped', why: 'dirty' }), /skipped: dirty/);
  assert.match(reportLine({ project: '/p', status: 'updated', branch: 'work/kit-2' }), /updated on branch work\/kit-2 \(pushed\); land it by/);
});

/** A project beside the kit: a repo with a local bare origin, a committed .claude with a lock and a stand-in kit.mjs. */
function project(parent: string, name: string, installed: string, opts: { remote?: boolean; link?: string; named?: boolean } = {}): string {
  const dir = join(parent, name);
  mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q', '-b', 'main');
  put(join(dir, '.claude', 'claude-packs.lock.json'), JSON.stringify({ kit: installed, packs: [], files: {} }));
  put(join(dir, '.claude', 'tools', 'kit.mjs'), "import { writeFileSync, appendFileSync } from 'node:fs';\nwriteFileSync('.claude/claude-packs.lock.json', JSON.stringify({ kit: '2.0.11', packs: [], files: {} }));\nappendFileSync('CLAUDE.md', 'generated block 2.0.11\\n');\n");
  put(join(dir, 'CLAUDE.md'), '# project\n');
  put(join(dir, 'package.json'), JSON.stringify(opts.named === false ? {} : { devDependencies: { '@thedecipherist/claude-packs': 'file:../claude-packs' } }));
  put(join(dir, '.gitignore'), '.claude/worktrees/\nnode_modules/\n');
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'start');
  if (opts.remote !== false) {
    const hub = join(parent, `${name}-hub.git`);
    execFileSync('git', ['init', '-q', '--bare', hub]);
    git(dir, 'remote', 'add', 'origin', hub);
    git(dir, 'push', '-q', 'origin', 'main');
    git(dir, 'fetch', '-q', 'origin');
  }
  if (opts.link) { mkdirSync(join(dir, 'node_modules', '@thedecipherist'), { recursive: true }); symlinkSync(opts.link, join(dir, 'node_modules', '@thedecipherist', 'claude-packs')); }
  return dir;
}

test('the projects beside the kit that use it are found by their package.json or their link, with their installed version', () => {
  const parent = scratchDir('ship-projects-');
  const kit = join(parent, 'claude-packs');
  mkdirSync(kit);
  git(kit, 'init', '-q', '-b', 'main');
  const named = project(parent, 'named', '2.0.4');
  const linked = project(parent, 'linked', '2.0.9', { named: false, link: kit });
  project(parent, 'unrelated', '2.0.4', { named: false });
  mkdirSync(join(parent, 'not-a-repo'));
  const found = findProjects(kit).map((f) => `${f.project.split('/').pop() ?? ''}@${f.installed}`).sort();
  assert.deepEqual(found, ['linked@2.0.9', 'named@2.0.4'], `named ${named} and linked ${linked}; the kit itself, an unrelated repo and a plain folder are not projects`);
});

test('an older project is updated on a new branch in a worktree inside it, committed by name and pushed; the others are skipped with the reason', () => {
  const parent = scratchDir('ship-projects-');
  const kit = join(parent, 'claude-packs');
  mkdirSync(kit);
  git(kit, 'init', '-q', '-b', 'main');
  const old = project(parent, 'old', '2.0.4');
  const current = project(parent, 'current', '2.0.11');
  const lonely = project(parent, 'lonely', '2.0.4', { remote: false });
  const said: string[] = [];
  const results = updateProjects(kit, '2.0.11', { PATH: process.env.PATH, HOME: parent, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' }, {}, (l) => said.push(l));
  const by = (p: string): string => results.find((r) => r.project === p)?.status ?? 'none';
  assert.equal(by(old), 'updated', said.join(' | '));
  assert.equal(by(current), 'current', 'a project already at the release is left alone');
  assert.equal(by(lonely), 'skipped');
  assert.match(said.join('\n'), /lonely: skipped: no remote named origin/);
  const tree = join(old, worktreeFor('2.0.11'));
  assert.ok(existsSync(tree), 'the worktree is inside the project');
  assert.equal(JSON.parse(readFileSync(join(tree, '.claude', 'claude-packs.lock.json'), 'utf8')).kit, '2.0.11');
  assert.match(git(tree, 'log', '-1', '--format=%s'), /^Kit update 2\.0\.11/);
  assert.deepEqual(git(tree, 'show', '--name-only', '--format=', 'HEAD').split('\n').sort(), ['.claude/claude-packs.lock.json', 'CLAUDE.md']);
  assert.match(git(join(parent, 'old-hub.git'), 'branch', '--list', branchFor('2.0.11')), /work\/kit-2\.0\.11/, 'the branch is on the remote');
  assert.equal(git(old, 'status', '--porcelain', '--untracked-files=no'), '', 'the project\'s own checkout is untouched');
  const again = updateProject(old, '2.0.11', { PATH: process.env.PATH, HOME: parent, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' }, {});
  assert.equal(again.status, 'skipped', 'run again: the branch exists, nothing is made twice');
  assert.match(again.why ?? '', /already exists/);
});
