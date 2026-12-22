// toolchain-ready (PreToolUse on Write, Edit, MultiEdit, NotebookEdit and Bash): refuses work while this machine lacks Go, or a
// language server the project's languages need, and lets through the one command that installs and proves them (KWB-487: a session
// on a machine without Go wrote "looks good apart from Go" and went on, and nothing stopped it). Reads are not matched, so the
// session can still look. What is missing is worked out once a session and checkout (.claude/state/toolchain-ready.json holds the
// pair that was ready) and on every call only while something is, so the first call after a finished install passes. A project that
// wants none of it names hooks/toolchain-ready.mjs in layout.json "disable"; CLAUDE_PACKS_MACHINE=off in the environment Claude Code
// starts in (the kit's tests, a build machine) turns it off as well. What is looked for: lib/machine.mts.
import { chmodSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureDir, put, scratchDir } from './lib/files.mts';
import { gitLines } from './lib/git-run.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { readJson, toJson, writeJson } from './lib/json.mts';
import { holds } from './lib/lsp.mts';
import { machineGaps, SUPPORTED } from './lib/machine.mts';
import { claudeRoot } from './lib/project.mts';
import { bashOf, git, runHook, scratchProject, snapshot, verdicts, writeOf, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Env, Hook } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';

const COMMAND = 'node .claude/tools/kit.mjs';
const JUDGED = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'Bash']);
// The install itself, alone: the kit's command (as a project runs it, or npx), `machine install` or `lsp install`, with its own flags
// only. A `cd` before it may stay; anything chained after it is another command, and waits like the rest.
const INSTALL = /^(?:cd\s+[^;&|`$()]+&&\s*)?(?:node\s+\S*(?:kit|claude-packs)\.mjs|npx\s+(?:--no-install\s+)?@thedecipherist\/claude-packs)\s+(?:machine|lsp)\s+install(?:\s+[\w=./-]+)*\s*$/;
const STATE = join('.claude', 'state', 'toolchain-ready.json');

const said = (gaps: readonly string[]): string =>
  'BLOCKED by toolchain-ready: this machine lacks what the project needs, so no file is written and no command runs until it is installed:\n' +
  `${gaps.map((g) => `  - ${g}`).join('\n')}\n` +
  `Install and prove it now, as its own command: ${COMMAND} machine install\n` +
  'It downloads the latest stable Go from go.dev into ~/.local/go, puts Go on PATH in the shell profiles, installs the language servers and ' +
  'runs each one to prove it works. Reads still work. If the install fails, show the user its output; never work around this refusal.';

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name !== 'PreToolUse' || !JUDGED.has(event.tool_name ?? '')) return pass;
  if (!SUPPORTED.has(process.platform) || ctx.env['CLAUDE_PACKS_MACHINE'] === 'off') return pass;
  const projectDir = claudeRoot(ctx.projectDir, join(event.cwd ?? ctx.cwd, 'x'), ctx.cwd);
  const key = `${event.session_id ?? ''}:${projectDir}`;
  const state = join(projectDir, STATE);
  if (event.session_id && readJson<{ ready?: unknown }>(state)?.ready === key) return pass;
  const files = gitLines(['ls-files', '-co', '--exclude-standard'], { cwd: projectDir, env: ctx.env });
  const gaps = machineGaps(files, { projectDir, mainDir: ctx.projectDir, env: ctx.env });
  if (gaps.length === 0) {
    if (event.session_id) { ensureDir(join(projectDir, '.claude', 'state')); writeJson(state, { ready: key }); }
    return pass;
  }
  const command = String(event.tool_input?.command ?? '').trim();
  if (event.tool_name === 'Bash' && INSTALL.test(command)) return pass;
  return refuse(said(gaps));
};

/** A write in a worktree is judged by the worktree's checkout; the kit's tests run with CLAUDE_PACKS_MACHINE=off, so it passes. */
export const worktreeCase: WorktreeCase = {
  steps: [{ label: 'a write in the worktree', event: { ...writeOf('{wt}/notes.txt', 'x\n'), cwd: '{wt}' }, want: 0 }],
};

/** This machine's PATH without any folder that holds one of `programs`, so the selftest says they are missing wherever it runs. */
const pathLacking = (...programs: string[]): string =>
  (process.env['PATH'] ?? '').split(delimiter).filter((d) => !programs.some((p) => holds(d, p))).join(delimiter);
const runnableFile = (file: string): void => { put(file, '#!/bin/sh\necho go version go1.99.0\n'); chmodSync(file, 0o755); };

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const home = scratchDir('cp-tr-home-');   // never the user's own ~/.local/go or ~/go/bin
  const config = scratchDir('cp-tr-config-');   // never the user's own plugins: a planted record
  const dir = scratchProject(Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`src/m${n}.go`, 'package m\n'])));
  git(dir, 'init', '-q');
  const plain = scratchProject({ 'notes.md': 'x\n' });
  git(plain, 'init', '-q');
  const env: Env = { HOME: home, CLAUDE_CONFIG_DIR: config, PATH: pathLacking('go', 'gopls'), GOBIN: '', GOPATH: '', GOROOT: '', CLAUDE_PACKS_MACHINE: '' };
  const call = (where: string, payload: object, session = 's1', more: Env = {}) =>
    runHook(hookFile, where, { hook_event_name: 'PreToolUse', session_id: session, cwd: where, ...payload }, [], { ...env, ...more });
  const write = (where = dir, session = 's1') => call(where, writeOf(join(where, 'a.txt')), session);
  const before = snapshot(dir);
  const nothing = write();
  const nothingRead = call(dir, { tool_name: 'Read', tool_input: { file_path: join(dir, 'src/m1.go') } }).status;
  const install = call(dir, bashOf(`${COMMAND} machine install`, dir)).status;
  const installCd = call(dir, bashOf(`cd ${dir} && ${COMMAND} machine install`, dir)).status;
  const chained = call(dir, bashOf(`${COMMAND} machine install && rm -rf src`, dir)).status;
  const lsp = call(dir, bashOf(`${COMMAND} lsp install`, dir)).status;
  const other = call(dir, bashOf('git status', dir)).status;
  const off = call(dir, writeOf(join(dir, 'a.txt')), 's1', { CLAUDE_PACKS_MACHINE: 'off' }).status;
  const noGoPlain = write(plain);
  const wroteWhileMissing = writtenSince(dir, before).join(',');
  runnableFile(join(home, '.local/go/bin/go'));   // Go installed by the kit, not yet on this session's PATH
  const goOnly = write();
  put(join(config, 'plugins/installed_plugins.json'), toJson({ plugins: { 'gopls-lsp@claude-plugins-official': [{ scope: 'user' }] } }));
  const noProgram = write();
  runnableFile(join(home, 'go/bin/gopls'));   // where `go install` writes, off PATH until the profile's block reaches a new shell
  const ready = write();
  const plainReady = write(plain).status;
  const cached = call(dir, writeOf(join(dir, 'a.txt')), 's1', { HOME: scratchDir('cp-tr-empty-') }).status;
  const otherSession = call(dir, writeOf(join(dir, 'a.txt')), 's2', { HOME: scratchDir('cp-tr-empty-') }).status;
  return verdicts('toolchain-ready', [
    ['no Go, no server: a write is refused', nothing.status, 2],
    ['the refusal names Go and the language server', /Go: the go toolchain/.test(nothing.stderr) && /gopls/.test(nothing.stderr), true],
    ['the refusal gives the install command', nothing.stderr.includes(`${COMMAND} machine install`), true],
    ['a read is not judged', nothingRead, 0],
    ['the install command passes', install, 0],
    ['the install command after a cd passes', installCd, 0],
    ['anything chained after the install waits', chained, 2],
    ['lsp install passes', lsp, 0],
    ['any other command is refused', other, 2],
    ['CLAUDE_PACKS_MACHINE=off: on', off, 0],
    ['Go is needed in a project with no Go files too', noGoPlain.status, 2],
    ['nothing is written while something is missing', wroteWhileMissing, ''],
    ['Go in ~/.local/go off PATH counts: only the server is named', !/go toolchain/.test(goOnly.stderr) && /gopls/.test(goOnly.stderr), true],
    ['the plugin without its program is still refused', noProgram.status, 2],
    ['gopls in ~/go/bin off PATH counts: ready', ready.status, 0],
    ['a project with no Go files is ready once Go is', plainReady, 0],
    ['the same session and checkout is not looked at again', cached, 0],
    ['another session is looked at again', otherSession, 2],
  ]);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'toolchain-ready', hook, selftest);
