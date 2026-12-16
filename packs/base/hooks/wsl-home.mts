// wsl-home (SessionStart): under WSL, says when the project is on a Windows drive (/mnt/c/...) and how to move it to the WSL home,
// where it runs many times faster. It refuses nothing, and on macOS, on plain Linux and in the WSL home it says nothing. A project
// that has to stay there names hooks/wsl-home.mjs in layout.json "disable". What is looked at: lib/wsl.mts.
import { fileURLToPath } from 'node:url';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { asRecord, parseJson } from './lib/json.mts';
import { runHook, scratchProject, snapshot, verdicts, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Env, Hook } from './lib/types.d.mts';
import { pass, say } from './lib/verdict.mts';
import { windowsDrive, wslNotice } from './lib/wsl.mts';

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name !== 'SessionStart') return pass;
  const cwd = event.cwd ?? ctx.cwd;
  const notice = wslNotice(windowsDrive(ctx.projectDir) === null ? cwd : ctx.projectDir, ctx.env);
  if (notice === '') return pass;
  return say({ systemMessage: notice, hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: notice } });
};

/** The folder decides, not the checkout: a worktree on Linux's own disk is told nothing, as the main checkout is not. */
export const worktreeCase: WorktreeCase = {
  steps: [{ label: 'a session in a worktree on this disk is told nothing', event: { hook_event_name: 'SessionStart', cwd: '{wt}' }, want: 0 }],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const dir = scratchProject({ 'a.txt': 'one\n' });
  const before = snapshot(dir);
  const said = (cwd: string, env: Env, event = 'SessionStart'): string =>
    String(asRecord(parseJson(runHook(hookFile, dir, { hook_event_name: event, cwd }, [], env).stdout))?.['systemMessage'] ?? '');
  const wsl = { WSL_DISTRO_NAME: 'Ubuntu' };
  const onDrive = said('/mnt/c/Users/me/app', wsl);
  return verdicts('wsl-home', [
    ['WSL, on the Windows drive: told', onDrive.includes('Windows drive C:'), true],
    ['with the command that moves it', onDrive.includes('cp -r "/mnt/c/Users/me/app" ~/projects/ && cd ~/projects/app'), true],
    ['WSL, in the WSL home: nothing', said('/home/me/projects/app', wsl), ''],
    ['another mount is no Windows drive', said('/mnt/data/app', wsl), ''],
    ['another event: nothing', said('/mnt/c/Users/me/app', wsl, 'Stop'), ''],
    ['it writes no file (the write trap)', writtenSince(dir, before).join(','), ''],
  ]);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'wsl-home', hook, selftest);
