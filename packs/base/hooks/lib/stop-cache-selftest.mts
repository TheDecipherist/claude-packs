// git-guard's selftest for the kept Stop verdict (W8.3), on a real repo whose "GitHub" is a bare repo beside it. Each case is a
// plant that must be seen red without the part it names: a Stop that serves its kept look when a commit has changed a ref (the
// key), one that needs the network while nothing changed (the cache), one that waits on a slow GitHub past its second (the cap),
// one that never warms the cache for the next Stop (the detached refresh), one that keeps a look across a push it saw (forget).
// A selftest module is left out of the repo lint's no-process gates (d-20): it runs as a process.
import { chmodSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { put } from './files.mts';
import { gitBin } from './git-run.mts';
import { hubRepo } from './hub-rig.mts';
import { toJson } from './json.mts';
import { git } from './selftest.mts';
import type { HookRun } from './selftest.mts';
import type { VerdictRow } from './types.d.mts';

const sleep = (s: number): void => { spawnSync('sleep', [String(s)]); };

/** A GIT_EXEC_PATH folder whose git-upload-pack holds its answer until `<root>/release` exists (a minute at most), then writes
 *  `<root>/slow-done`: a GitHub that is slow for exactly as long as the test says, whatever the machine's load (KWB-484). */
function slowGitHub(root: string): string {
  const real = spawnSync(gitBin(process.env), ['--exec-path'], { encoding: 'utf8' }).stdout.trim();
  const shim = join(root, 'slow-exec');
  mkdirSync(shim);
  for (const f of readdirSync(real)) if (f !== 'git-upload-pack') symlinkSync(join(real, f), join(shim, f));
  const release = join(root, 'release');
  writeFileSync(join(shim, 'git-upload-pack'), `#!/bin/sh\ni=0\nwhile [ ! -e "${release}" ] && [ $i -lt 600 ]; do sleep 0.1; i=$((i+1)); done\ntouch "${join(root, 'slow-done')}"\nexec "${real}/git-upload-pack" "$@"\n`);
  chmodSync(join(shim, 'git-upload-pack'), 0o755);
  return shim;
}

export function stopCacheCases(hookFile: string): VerdictRow[] {
  const { top, dir, hub, commit, push, run: runAt } = hubRepo('git-guard-stopcache-');
  const stop = (): HookRun => runAt(hookFile, { hook_event_name: 'Stop', stop_hook_active: false });
  const kept = join(dir, '.git', 'claude-packs-stop.json');
  const cases: VerdictRow[] = [];
  commit('first');
  push('main');
  cases.push(['everything pushed: Stop passes', stop().status, 0]);
  cases.push(['and the look is kept in the git dir', existsSync(kept), true]);
  renameSync(hub, `${hub}.away`);
  const quiet = stop();
  renameSync(`${hub}.away`, hub);
  cases.push(['no ref changed: the kept look answers, with GitHub out of reach and no note of it', quiet.status === 0 && !/not checked|could not be reached/.test(quiet.stdout), true]);
  commit('two');
  const fresh = stop();
  cases.push(['a new commit changes a ref: the kept look is not served, the commit GitHub lacks is refused (the plant)', fresh.status, 2]);
  cases.push(['and the refusal names the branch', /main/.test(fresh.stderr), true]);
  push('main');
  cases.push(['pushed: Stop passes again, from a fresh look', stop().status, 0]);
  cases.push(['a look kept, the same Stop twice: the second is the kept one', existsSync(kept), true]);

  // a slow GitHub: one second, the existing note, and the look kept for the next Stop by a detached refresh
  commit('three');
  rmSync(kept, { force: true }); // the clean look of before: what is kept after this is the refresh's
  put(join(dir, '.claude/layout.json'), toJson({ folders: {}, guards: { git: { house: true } } })); // from here a Stop gives GitHub the default second
  const was = process.env['GIT_EXEC_PATH'];
  process.env['GIT_EXEC_PATH'] = slowGitHub(top);
  const slow = stop();
  // judged by a gate, not by any clock (KWB-484): the slow GitHub cannot answer until the test releases it, so if the Stop had
  // waited for it, the Stop could not have returned yet; a timed GitHub lost this race on a loaded machine (load 20)
  const waited = existsSync(join(top, 'slow-done'));
  cases.push(['GitHub holds its answer: Stop goes ahead, with the "not checked" note', slow.status === 0 && /GitHub was not checked/.test(slow.stdout), true]);
  cases.push(['it did not wait out the slow GitHub: the cap (a second) answered before GitHub did', waited, false]);
  writeFileSync(join(top, 'release'), ''); // now GitHub answers, and the detached refresh can take its look
  for (let i = 0; i < 240 && !existsSync(kept); i++) sleep(0.25); // up to a minute: the refresh waits on the slow GitHub too
  cases.push(['the detached refresh took the look and kept it for the next Stop', existsSync(kept), true]);
  rmSync(join(top, 'slow-done'), { force: true });
  rmSync(join(top, 'release'), { force: true }); // GitHub holds its answer again: the kept refusal is read against it once (KWB-514), and stands when it cannot answer in the second
  const warm = stop();
  const quick = !existsSync(join(top, 'slow-done')); // returned before the slow GitHub could end, so it did not ask it
  if (was === undefined) delete process.env['GIT_EXEC_PATH']; else process.env['GIT_EXEC_PATH'] = was;
  cases.push(['the next Stop is answered from it, whole: the commit GitHub lacks is refused', warm.status, 2]);
  cases.push(['and without waiting on the slow GitHub', quick, true]);
  put(join(dir, '.claude/layout.json'), toJson({ folders: {}, guards: { git: { house: true, stopLiveMs: 20_000 } } })); // the cap is proved: a Stop waits for GitHub again, or a loaded machine fails the cases below (KWB-542)
  const sawPush = runAt(hookFile, { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git push origin main' } });
  cases.push(['a push the hook saw passes its laws', sawPush.status, 0]);
  cases.push(['and drops the kept look (a push by URL moves no ref)', existsSync(kept), false]);
  // KWB-514: a kept refusal is keyed on local refs, and a push by URL (the house's only push form) moves none
  cases.push(['a commit GitHub lacks: refused, and the refusal is kept', stop().status === 2 && existsSync(kept), true]);
  git(dir, 'push', '-q', hub, 'main'); // by URL, as the house pushes: no tracking ref moves, no push command seen by the hook
  const byUrl = stop();
  cases.push(['pushed by URL since the kept refusal: Stop reads GitHub and passes (the plant: the kept look served for 60 s)', byUrl.status, 0]);
  rmSync(top, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); // a detached refresh may still be writing in it (KWB-486)
  return cases;
}
