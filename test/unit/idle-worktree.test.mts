// KWB-585: a new worktree's first build configures and compiles everything, so `worktree add` switches an idle worktree that already
// holds a built build folder. Planted: an idle built one, a dirty one, one a process runs in, one an agent just beat in, one just made,
// an unpushed one, and none built. Nothing with work in it is ever switched.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, realpathSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { addWorktree } from '../../lib/kit-worktree.mts';
import { put } from '../../packs/base/hooks/lib/files.mts';
import { hook as heartbeat } from '../../packs/base/hooks/heartbeat.mts';
import { contextOf } from '../../packs/base/hooks/lib/hook-log.mts';
import { running, survey } from '../../packs/base/hooks/lib/idle-worktree.mts';
import { git, projectWith } from '../kit-cli.mts';

const NOBODY = { rows: [], cwds: new Map<number, string>() };

function repo(): string {
  const dir = realpathSync(projectWith({ '.claude/layout.json': '{"folders":{}}', '.gitignore': 'out/\n.claude/\nnode_modules/\n', 'a.txt': 'a\n' }, 'idle-'));
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '-f', '.claude/layout.json', '.gitignore', 'a.txt');
  git(dir, 'commit', '-q', '-m', 'one');
  git(dir, 'init', '-q', '--bare', '-b', 'main', `${dir}.hub.git`);
  git(dir, 'remote', 'add', 'origin', `${dir}.hub.git`);
  git(dir, 'push', '-q', 'origin', 'main');
  return dir;
}

/** A worktree whose branch holds a commit of its own (pushed unless said), with a built CMake folder unless `built` is false. */
function tree(dir: string, name: string, { built = true, pushed = true } = {}): string {
  const at = join(dir, '.claude/worktrees', name);
  git(dir, 'worktree', 'add', '-q', at, '-b', `work/${name}`, 'main');
  put(join(at, `${name}.txt`), name);
  git(at, 'add', `${name}.txt`);
  git(at, 'commit', '-q', '-m', name);
  if (pushed) git(at, 'push', '-q', 'origin', `work/${name}`);
  if (built) { put(join(at, 'out/dev/build.ninja'), ''); put(join(at, 'out/dev/obj/a.o'), ''); }
  return at;
}

const branchOf = (at: string): string => git(at, 'symbolic-ref', '--short', 'HEAD').trim();

test('an idle built worktree is switched to the new branch, its build folder kept', () => {
  const dir = repo();
  const idle = tree(dir, 'idle');
  const added = addWorktree(dir, 'next', 'work/next', 'origin/main', { processes: NOBODY });
  assert.equal(added.tree, idle);
  assert.deepEqual(added.reused, [join(idle, 'out/dev')]);
  assert.equal(branchOf(idle), 'work/next');
  assert.equal(git(idle, 'rev-parse', 'HEAD'), git(dir, 'rev-parse', 'main'));
  assert.equal(existsSync(join(idle, 'out/dev/obj/a.o')), true);
  assert.equal(existsSync(join(dir, '.claude/worktrees/next')), false);
});

test('a dirty, a busy, a beating, a just made and an unpushed worktree are left as they are, and the new one says why', async () => {
  const dir = repo();
  const dirty = tree(dir, 'dirty');
  put(join(dirty, 'a.txt'), 'changed');
  const busy = tree(dir, 'busy');
  const beating = tree(dir, 'beating');
  put(join(dir, '.claude/logs/heartbeats/beating.json'), JSON.stringify({ t: new Date().toISOString(), event: 'post' }));
  const local = tree(dir, 'local', { pushed: false });
  const made = join(dir, '.claude/worktrees/made');
  git(dir, 'worktree', 'add', '-q', made, '-b', 'work/made', 'main');
  put(join(made, 'out/dev/Makefile'), '');
  put(join(made, 'out/dev/a.o'), '');
  const sleeper = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 30000)', join(busy, 'out/dev')], { stdio: 'ignore' });
  try {
    await new Promise((done) => sleeper.once('spawn', done));
    const added = addWorktree(dir, 'next', 'work/next', 'main', { processes: running() });
    assert.equal(added.reused, null);
    assert.equal(added.tree, join(dir, '.claude/worktrees/next'));
    const why = added.because.join('\n');
    assert.match(why, /dirty: it holds uncommitted work/);
    assert.match(why, /busy: a process runs in it/);
    assert.match(why, /beating: an agent worked in it/);
    assert.match(why, /local: its HEAD is not pushed/);
    assert.match(why, /made: its branch work\/made was just made/);
    for (const [at, name] of [[dirty, 'dirty'], [busy, 'busy'], [beating, 'beating'], [local, 'local'], [made, 'made']] as const) {
      assert.equal(branchOf(at), `work/${name}`);
    }
  } finally {
    sleeper.kill();
  }
});

test('none built: a new worktree, and it says so; --fresh never reuses; the caller\'s own worktree is never switched', () => {
  const dir = repo();
  tree(dir, 'bare', { built: false });
  const first = addWorktree(dir, 'one', 'work/one', 'main', { processes: NOBODY });
  assert.deepEqual(first.because, ['no worktree holds a built build folder']);
  const idle = tree(dir, 'idle');
  const second = addWorktree(dir, 'two', 'work/two', 'main', { processes: NOBODY, fresh: true });
  assert.equal(second.tree, join(dir, '.claude/worktrees/two'));
  assert.equal(branchOf(idle), 'work/idle');
  assert.deepEqual([...survey(dir, { env: process.env, caller: join(idle, 'out'), processes: NOBODY })].map((s) => s.why), ['this session works in it']);
});

test('a process whose working folder is in the worktree keeps it', () => {
  const dir = repo();
  const idle = tree(dir, 'idle');
  const [found] = [...survey(dir, { env: process.env, processes: { rows: [], cwds: new Map([[7, join(idle, 'out')]]) } })];
  assert.equal(found?.why, 'a process runs in it (pid 7)');
});

test('KWB-634: a second add waits for the one that is switching, and never takes the worktree it was just given', async () => {
  const dir = repo();
  const idle = tree(dir, 'idle');
  const lock = join(dir, '.git/claude-packs-reuse.lock');
  // another agent's add, mid-way: it holds the reuse lock, and switches the idle worktree while this add is already asking
  const first = `const fs = require('node:fs'); const cp = require('node:child_process'); fs.writeFileSync(process.argv[1], String(process.pid));
    setTimeout(() => { cp.execFileSync('git', ['-C', process.argv[2], 'switch', '-q', '-c', 'work/first']); fs.rmSync(process.argv[1]); }, 1500);`;
  const other = spawn(process.execPath, ['-e', first, lock, idle], { stdio: 'inherit' });
  const ended = new Promise((done) => other.once('exit', done));
  while (!existsSync(lock)) await new Promise((done) => setTimeout(done, 20));
  const added = addWorktree(dir, 'second', 'work/second', 'main', { processes: NOBODY });
  await ended;
  assert.equal(added.reused, null);
  assert.equal(branchOf(idle), 'work/first');
  assert.equal(existsSync(lock), false);
});

/** A session's tool call as Claude Code hands it to the heartbeat: its hooks are read from `from`. */
function sessionCall(from: string, { pid = process.pid as number | null, session = 'lead-1', now = Date.now(), cwd = from } = {}): void {
  const env = { CLAUDE_PROJECT_DIR: from, ...(pid === null ? {} : { CLAUDE_PID: String(pid) }) };
  const event = { hook_event_name: 'PreToolUse', session_id: session, cwd, tool_name: 'Read', tool_input: {} };
  void heartbeat(event, { ...contextOf({ projectDir: from, cwd, env }), now });
}

/** Each worktree's verdict with the agents' beats gone, so only what holds it besides them speaks. */
function whyAll(dir: string, env: NodeJS.ProcessEnv = process.env): (string | null)[] {
  rmSync(join(dir, '.claude/logs/heartbeats'), { recursive: true, force: true });
  return [...survey(dir, { env, processes: NOBODY })].map((s) => s.why);
}

test('KWB-649: the worktree a live session runs its hooks from is never switched; the only idle one gives a new one', () => {
  const dir = repo();
  const own = tree(dir, 'own');
  sessionCall(own, { cwd: dir });
  const added = addWorktree(dir, 'next', 'work/next', 'main', { processes: NOBODY });
  assert.equal(added.reused, null);
  assert.equal(added.tree, join(dir, '.claude/worktrees/next'));
  assert.match(added.because.join('\n'), /own: a live session runs from it/);
  assert.equal(branchOf(own), 'work/own');
});

test('KWB-649: beside a session\'s worktree another idle one is given', () => {
  const dir = repo();
  const own = tree(dir, 'own');
  const other = tree(dir, 'other');
  put(join(other, 'far.txt'), 'far');                 // the farther of the two: without the lease the session's own is taken first
  git(other, 'add', 'far.txt');
  git(other, 'commit', '-q', '-m', 'far');
  git(other, 'push', '-q', 'origin', 'work/other');
  sessionCall(own);
  assert.equal(addWorktree(dir, 'next', 'work/next', 'main', { processes: NOBODY }).tree, other);
  assert.equal(branchOf(own), 'work/own');
});

test('KWB-649: a lead working in a worktree holds it; an ended session and a long silent one with no pid hold none', () => {
  const dir = repo();
  const own = tree(dir, 'own');
  sessionCall(dir, { cwd: join(own, 'out') });
  assert.match(whyAll(dir)[0] ?? '', /a live session runs from it/);
  const ended = spawnSync(process.execPath, ['-e', '']).pid;
  sessionCall(own, { pid: ended });
  assert.deepEqual(whyAll(dir), [null]);
  sessionCall(own, { pid: null });
  assert.match(whyAll(dir)[0] ?? '', /a live session runs from it/);
  sessionCall(own, { pid: null, now: Date.now() - 13 * 60 * 60_000 });
  assert.deepEqual(whyAll(dir), [null]);
});

test('KWB-649: the asking session\'s own CLAUDE_PROJECT_DIR holds its worktree before any beat', () => {
  const dir = repo();
  const own = tree(dir, 'own');
  assert.deepEqual(whyAll(dir, { ...process.env, CLAUDE_PROJECT_DIR: own }), ['a live session runs from it']);
});

test('a clean built worktree another agent named lately is held, by a relative path; hours later it is free (KWB-696)', async () => {
  const dir = repo();
  const other = tree(dir, 'other');
  const mine = tree(dir, 'mine', { built: false });
  const call = async (command: string, at: number): Promise<void> => {
    const ctx = { ...contextOf({ projectDir: dir, cwd: dir, env: { CLAUDE_PROJECT_DIR: dir } }), now: at };
    await heartbeat({ hook_event_name: 'PostToolUse', cwd: mine, agent_id: 'b2', tool_name: 'Bash', tool_input: { command } }, ctx);
  };
  await call('../other/out/dev/app --render', Date.now());
  const held = addWorktree(dir, 'next', 'work/next', 'origin/main', { processes: NOBODY });
  assert.equal(held.reused, null);
  assert.match(held.because.join('\n'), /other: an agent named it \d+ min ago/);
  assert.equal(branchOf(other), 'work/other');
  await call(`ls ${other}`, Date.now() - 3 * 3600_000);
  assert.equal(addWorktree(dir, 'later', 'work/later', 'origin/main', { processes: NOBODY }).tree, other);
});
