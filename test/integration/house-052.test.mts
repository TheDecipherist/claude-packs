// A project installed at 0.5.x and updated: every hook and check since is switched on (KWB-626) and update prints the list;
// git-guard still leaves main alone until refuseTrunk.
// The install is by the old kit itself (git archive of c671865), so this flow installs on purpose.
import { execFileSync } from 'node:child_process';
import { KIT, assert, existsSync, fresh, git, hookRun, join, mkdirSync, readFileSync, registeredHooks, run, test, writeFileSync } from '../kit-cli.mts';

test('a 0.5.x project updated to 0.6.0 switches on what the packs hold, and update prints the list', () => {
  const kit052 = fresh('cph-');
  // two steps, so a commit the checkout lacks fails here by name: in a pipe the shell reported only tar's exit, and an empty tar
  // left no kit to run (the Mac suite, from a copy without the history: KWB-158's sweep); no sh, so Windows runs it too
  const archive = execFileSync('git', ['-C', KIT, 'archive', 'c671865'], { maxBuffer: 1 << 28 });
  execFileSync('tar', ['-x', '-C', kit052], { input: archive });
  const dir = fresh('cph-');
  execFileSync('node', [join(kit052, 'bin/claude-packs.mjs'), 'init', 'audio-core', 'gpu-painter', '--dir', dir], { encoding: 'utf8' });
  const before = readFileSync(join(dir, '.claude/settings.json'), 'utf8');
  // 0.9.0 (KWB-1): an older synth fails doctor until it writes design/shape.json; the shape hooks are the law and switch on
  let first = '';   // the run that switches them on, red for the shape file
  assert.throws(() => run(dir, 'update'), (e: { stdout?: unknown }) => /no design\/shape\.json: a synth writes down/.test(first = String(e.stdout)));
  mkdirSync(join(dir, 'design'), { recursive: true });
  writeFileSync(join(dir, 'design/shape.json'), '{ "concepts": {}, "exclude": [] }\n');
  const out = run(dir, 'update');
  assert.doesNotMatch(out, /shape-law|brief-guard/, 'switched on by the first update already');
  // KWB-626: everything a pack holds is on, but for what has a decision with its reason
  const on = first.split('\n').find((line) => line.includes('switching on')) ?? '';
  for (const item of ['hooks/git-guard.mjs', 'hooks/build-guard.mjs', 'hooks/time-guard.mjs', 'hooks/user-asks.mjs', 'hooks/browser-guard.mjs', 'checks/no-opengl.json', 'checks/no-code-after-midline-comment.json']) {
    assert.ok(on.includes(item), item);
    assert.ok(existsSync(join(dir, '.claude', item)), `${item} installed`);
  }
  assert.ok(!existsSync(join(dir, '.claude/hooks/idle-wake.mjs')), 'off by the pack\'s decision');
  assert.ok(first.indexOf('switching on') < first.indexOf('Packs:'), 'the list comes before the work');
  assert.doesNotMatch(out, /switching on/, 'nothing new the second time');
  assert.match(before, /protect-vendor/);
  assert.ok(registeredHooks(dir).includes('protect-vendor'), 'what it had stays on');
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'x');
  const commit = hookRun(dir, 'git-guard.mjs', { tool_name: 'Bash', tool_input: { command: 'git commit -m x -- a.h' }, cwd: dir });
  assert.equal(commit.status, 0, 'no trunk refusal unless refuseTrunk');
  assert.equal(hookRun(dir, 'git-guard.mjs', { tool_name: 'Bash', tool_input: { command: 'git add -A' }, cwd: dir }).status, 0, 'no house laws unless house');
  assert.doesNotMatch(run(dir, 'update'), /switching on/, 'nothing new the second time');
});
