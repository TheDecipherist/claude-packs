// KWB-456: start-project makes a new project beside the current one: a folder, a git repository, a .gitignore as the first
// commit, the sources moved in; and (unless --no-kit) the kit installed from npm as the second commit. It refuses every bad case
// before it makes anything, never follows a link out, and a failed install leaves the first commit alone.
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, symlinkSync } from 'node:fs';
import { KIT, assert, fresh, join, put, test } from '../../kit-cli.mts';
import { badName, parseArgs, startProject } from '../../../packs/base/tools/start-project.mts';
import type { Start } from '../../../packs/base/tools/start-project.mts';

process.env.GIT_AUTHOR_NAME = process.env.GIT_COMMITTER_NAME = 'Tester';
process.env.GIT_AUTHOR_EMAIL = process.env.GIT_COMMITTER_EMAIL = 'tester@example.invalid';

/** A projects folder holding the current project (a git repository), and a downloads folder outside every project. */
function world(): { projects: string; current: string; downloads: string } {
  const base = fresh('start-project-');
  const projects = join(base, 'projects');
  const current = join(projects, 'current');
  const downloads = join(base, 'downloads');
  mkdirSync(current, { recursive: true });
  mkdirSync(downloads);
  spawnSync('git', ['init', '-q'], { cwd: current });
  return { projects, current, downloads };
}

const run = (s: Start, current: string): { code: number; lines: string[] } => {
  const lines: string[] = [];
  return { code: startProject(s, current, (l) => lines.push(l)), lines };
};
const bare = (name: string, extra: Partial<Start> = {}): Start => ({ name, kit: null, ...extra });
const commits = (dir: string): string[] => spawnSync('git', ['log', '--format=%s'], { cwd: dir, encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean);

test('start-project makes the project in the folder holding the current one, with a git repo and a .gitignore as the first commit', () => {
  const w = world();
  const { code, lines } = run(bare('jupiter80'), w.current);
  assert.equal(code, 0, lines.join('\n'));
  const dir = join(w.projects, 'jupiter80');
  assert.ok(existsSync(join(dir, '.git')));
  assert.equal(readFileSync(join(dir, '.gitignore'), 'utf8'), 'sources/\nout/\nnode_modules/\n.env\n');
  assert.equal(commits(dir).length, 1);
  assert.ok(lines.some((l) => l.includes(dir)) && lines.some((l) => l.includes('first commit')), lines.join('\n'));
});

test('start-project moves the sources in, removes the emptied folder, and moves a link as a link', () => {
  const w = world();
  const dl = join(w.downloads, 'JUPITER-80');
  put(join(dl, 'a.txt'), 'a\n');
  put(join(dl, 'deep/b.txt'), 'b\n');
  const precious = join(w.downloads, 'precious');
  put(join(precious, 'p.txt'), 'p\n');
  symlinkSync(precious, join(dl, 'out-link'));
  const { code, lines } = run(bare('jupiter80', { sources: dl }), w.current);
  assert.equal(code, 0, lines.join('\n'));
  const src = join(w.projects, 'jupiter80', 'sources');
  assert.deepEqual(readdirSync(src).sort(), ['a.txt', 'deep', 'out-link']);
  assert.ok(lstatSync(join(src, 'out-link')).isSymbolicLink(), 'the link is still a link');
  assert.ok(existsSync(join(precious, 'p.txt')), 'what the link led to is untouched');
  assert.ok(!existsSync(dl), 'the emptied folder is gone');
  assert.equal(commits(join(w.projects, 'jupiter80')).length, 1, 'sources are ignored, not committed');
});

test('start-project refuses each bad case loudly and makes nothing', () => {
  const w = world();
  const dl = join(w.downloads, 'dl');
  put(join(dl, 'a.txt'), 'a\n');
  mkdirSync(join(w.projects, 'taken'));
  const insideProject = join(w.current, 'sub');
  put(join(insideProject, 'x.txt'), 'x\n');
  const link = join(w.downloads, 'link');
  symlinkSync(dl, link);
  const bad: [string, Start][] = [
    ['a slash', bare('a/b')], ['dot-dot', bare('..')], ['dot-dot inside', bare('a..b')], ['an upper-case name', bare('Jupiter')],
    ['a leading dot', bare('.hidden')], ['no name', bare('')], ['a target that exists', bare('taken')],
    ['a missing sources folder', bare('fine', { sources: join(w.downloads, 'nope') })],
    ['sources inside a project', bare('fine', { sources: insideProject })],
    ['sources that is a link', bare('fine', { sources: link })],
    ['a root that does not exist', bare('fine', { root: join(w.downloads, 'no-root') })],
  ];
  for (const [what, s] of bad) {
    const { code, lines } = run(s, w.current);
    assert.equal(code, 1, what);
    assert.ok(lines.join('\n').includes('refused'), `${what}: ${lines.join('\n')}`);
  }
  assert.deepEqual(readdirSync(w.projects).sort(), ['current', 'taken']);
  assert.ok(existsSync(join(dl, 'a.txt')) && existsSync(join(insideProject, 'x.txt')), 'no source was touched');
  assert.equal(badName('jupiter-80_v2.1'), null);
});

test('start-project makes the project in the folder --root names, and in the parent otherwise', () => {
  const w = world();
  const { code, lines } = run(bare('elsewhere', { root: w.downloads }), w.current);
  assert.equal(code, 0, lines.join('\n'));
  assert.ok(existsSync(join(w.downloads, 'elsewhere/.git')) && !existsSync(join(w.projects, 'elsewhere')));
});

test('the command line: one name, the flags, and nothing it does not know', () => {
  assert.equal(parseArgs(['x', '--no-kit']).start?.kit, null);
  const k = parseArgs(['x', '--packs', 'base,cpp', '--sources', '/a', '--root', '/r']).start;
  assert.deepEqual(k?.kit?.packs, ['base', 'cpp']);
  assert.equal(k?.sources, '/a');
  assert.equal(k?.root, '/r');
  for (const argv of [[], ['a', 'b'], ['a', '--wat'], ['a', '--sources'], ['a', '--packs', 'x', '--like', 'y']]) assert.ok(parseArgs(argv).error, argv.join(' '));
});

/** The kit and yaml as tarballs, so an install needs no network (the kit's one runtime dependency is yaml). */
function tarballs(): string[] {
  const out = fresh('start-project-tgz-');
  const pack = (src: string): string => {
    const r = spawnSync('npm', ['pack', '--ignore-scripts', '--silent', '--pack-destination', out, src], { cwd: KIT, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return join(out, r.stdout.trim().split('\n').pop() ?? '');
  };
  return [pack(KIT), pack(join(KIT, 'node_modules/yaml'))];
}
const offline = (): void => { Object.assign(process.env, { npm_config_offline: 'true', npm_config_fetch_retries: '0', npm_config_audit: 'false', npm_config_fund: 'false', npm_config_update_notifier: 'false' }); };

test('start-project installs the kit from npm and commits it as the second commit', { timeout: 300_000 }, () => {
  offline();
  const w = world();
  const { code, lines } = run({ name: 'newproj', kit: { packs: null, like: null, from: tarballs() } }, w.current);
  assert.equal(code, 0, lines.join('\n'));
  const dir = join(w.projects, 'newproj');
  assert.equal(commits(dir).length, 2, lines.join('\n'));
  assert.ok(existsSync(join(dir, '.claude/claude-packs.lock.json')) && existsSync(join(dir, 'package.json')));
  const tracked = spawnSync('git', ['ls-files'], { cwd: dir, encoding: 'utf8' }).stdout;
  assert.ok(tracked.includes('package.json') && tracked.includes('.claude/') && !tracked.includes('node_modules'));
  assert.ok(lines.some((l) => l.includes('installed @thedecipherist/claude-packs') && l.includes('packs:')), lines.join('\n'));
});

test('a failed kit install leaves the repository with its first commit only', { timeout: 120_000 }, () => {
  offline();
  const w = world();
  const { code, lines } = run({ name: 'broken', kit: { packs: null, like: null, from: [join(w.downloads, 'no-such-kit.tgz')] } }, w.current);
  assert.equal(code, 1);
  assert.equal(commits(join(w.projects, 'broken')).length, 1, lines.join('\n'));
  assert.ok(lines.some((l) => l.includes('the kit install failed')), lines.join('\n'));
});
