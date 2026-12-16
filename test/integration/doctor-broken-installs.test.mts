// KWB-385 (bandwarp WB-1094, WB-1095): doctor and doctor --strict were OK while every tool call crashed with "Cannot find module" (a hook
// registered and its file, or a file it imports, not installed) and while node_modules held a kit other than the lock's. Each planted
// fault is red in doctor, and a crash on load is a line of `logs crashes`.
import { assert, cli, existsSync, join, put, readFileSync, rmSync, spawnSync, test, writeFileSync } from '../kit-cli.mts';
import { fixture } from '../fixtures/installs.mts';
import { scratchDir } from '../../packs/base/hooks/lib/files.mts';

const KIT = '@thedecipherist/claude-packs';
const problems = (dir: string): string => cli(dir, 'doctor').stdout.split('\n').filter((l) => l.includes('PROBLEM')).join('\n');
const settingsOf = (dir: string): Record<string, unknown> => JSON.parse(readFileSync(join(dir, '.claude/settings.json'), 'utf8')) as Record<string, unknown>;

test('a folder with no install is told to run init, with no raw error (KWB-439)', () => {
  const r = cli(scratchDir('no-install-'), 'doctor');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /no packs installed \(run `npx/);
  assert.doesNotMatch(`${r.stdout}${r.stderr}`, /ENOENT/);
});

test('a clean install has none of these problems', () => {
  assert.equal(problems(fixture('base')), '');
});

test('a hook the table names, with no file, is red', () => {
  const dir = fixture('base');
  rmSync(join(dir, '.claude/hooks/stay-inside.mjs'));
  assert.match(problems(dir), /hooks\.json has a row for stay-inside but \.claude\/hooks has no such hook/);
});

test('a hook a settings.json command names, with no file, is red: the file is named', () => {
  const dir = fixture('base');
  const settings = settingsOf(dir);
  const hooks = settings.hooks as Record<string, { matcher?: string; hooks: { type: string; command: string }[] }[]>;
  (hooks.PreToolUse ??= []).push({ hooks: [{ type: 'command', command: 'node "$CLAUDE_PROJECT_DIR/.claude/hooks/app-proof.mjs"' }] });
  writeFileSync(join(dir, '.claude/settings.json'), JSON.stringify(settings, null, 2));
  assert.match(problems(dir), /settings\.json runs \.claude\/hooks\/app-proof\.mjs, which is not installed/);
});

test('a file an installed hook imports, not installed, is red: both files are named', () => {
  const dir = fixture('base');
  rmSync(join(dir, '.claude/hooks/lib/crash-policy.mjs'));
  assert.match(problems(dir), /\.claude\/hooks\/run-hooks\.mjs imports \.\/lib\/crash-policy\.mjs, which is not installed/);
});

test('node_modules holding a kit other than the lock\'s is red, naming both versions', () => {
  const dir = fixture('base');
  const lock = JSON.parse(readFileSync(join(dir, '.claude/claude-packs.lock.json'), 'utf8')) as { kit: string };
  put(join(dir, `node_modules/${KIT}/package.json`), JSON.stringify({ name: KIT, version: '1.9.0' }));
  assert.notEqual(lock.kit, '1.9.0');
  assert.match(problems(dir), new RegExp(`node_modules holds ${KIT} 1\\.9\\.0, but the lock says kit ${lock.kit.replace(/\./g, '\\.')}`));
  put(join(dir, `node_modules/${KIT}/package.json`), JSON.stringify({ name: KIT, version: lock.kit }));
  assert.equal(problems(dir), '', 'the lock\'s own kit is not a problem');
});

// the crash that was never logged: a runner that cannot load a hook module (the file is gone) judged the call, refused it once and said
// so, and `logs crashes` must list it
test('a hook that cannot be loaded is a crash in `logs crashes`, and the call is refused once', () => {
  const dir = fixture('base');
  rmSync(join(dir, '.claude/hooks/stay-inside.mjs'));
  const payload = JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'ls' }, cwd: dir, session_id: 's1' });
  const r = spawnSync('node', [join(dir, '.claude/hooks/run-hooks.mjs')], { input: payload, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dir, CLAUDE_PACKS_NO_DAEMON: '1' } });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /stay-inside crashed/);
  assert.ok(existsSync(join(dir, '.claude/logs/crashes.jsonl')), 'the crash has its own log');
  assert.match(cli(dir, 'logs', 'crashes').stdout, /stay-inside/);
});
