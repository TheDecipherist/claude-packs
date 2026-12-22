// claude-packs lsp: the language servers this project would gain from, and what this machine lacks of them. `lsp install` installs both
// halves, the plugin and the program it starts; `init` installs the plugins alone, since a program goes on the whole machine
// and is installed only when asked for. The rows and the look are the hooks' (packs/base/hooks/lib/lsp.mts).
import { spawnSync } from 'node:child_process';
import { dirname } from 'node:path';
import { gitOut } from '../packs/base/hooks/lib/git-run.mts';
import type { LspGap } from '../packs/base/hooks/lib/lsp.mts';
import { lspGaps, lspNotice, MARKETPLACES } from '../packs/base/hooks/lib/lsp.mts';
import type { Env, Logger } from '../packs/base/hooks/lib/types.d.mts';
import { kitCommand } from './kit-command.mts';
import { filesOf } from './project-files.mts';

/** Runs one command in the project and says whether it worked; a test hands in its own, so none installs anything. */
export type RunCommand = (words: readonly string[] | string, dir: string, env?: Env) => boolean;
const TIMEOUT = 5 * 60 * 1000;
const runIt: RunCommand = (words, dir, env = process.env) => (typeof words === 'string'
  ? spawnSync(words, { cwd: dir, env, shell: true, stdio: 'inherit', timeout: TIMEOUT })
  : spawnSync(words[0] ?? '', words.slice(1), { cwd: dir, env, stdio: ['ignore', 'ignore', 'inherit'], timeout: TIMEOUT })).status === 0;

export interface LspOptions { log?: Logger; env?: Env; run?: RunCommand }

/** The main checkout a worktree belongs to (a plugin installed for it serves the worktree too); the folder itself where it is no repo. */
export function mainOf(dir: string, env: Env): string {
  const common = gitOut(['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: dir, env });
  return common ? dirname(common) : dir;
}
const gapsOf = (dir: string, env: Env): LspGap[] => lspGaps(filesOf(dir, env), { projectDir: dir, mainDir: mainOf(dir, env), env });

function installPlugin({ server }: LspGap, dir: string, run: RunCommand, log: Logger): boolean {
  const source = MARKETPLACES[server.plugin.split('@')[1] ?? ''];
  if (source !== undefined) run(['claude', 'plugin', 'marketplace', 'add', source], dir);   // already added says so; the install is the judge
  const ok = run(['claude', 'plugin', 'install', server.plugin, '--scope', 'project'], dir);
  log(ok ? `  ${server.language}: ${server.plugin} installed for this project` : `  ${server.language}: ${server.plugin} could not be installed: run \`claude plugin install ${server.plugin} --scope project\` to see why`);
  return ok;
}

/** `init`'s half: the plugins the project's languages need (doctor, which runs next, says what is still missing). CLAUDE_PACKS_LSP=off
 *  installs none. */
export function lspAtInit(dir: string, { log = console.log, env = process.env, run = runIt }: LspOptions = {}): void {
  if (env['CLAUDE_PACKS_LSP'] !== 'off') for (const gap of gapsOf(dir, env).filter((g) => g.needsPlugin)) installPlugin(gap, dir, run, log);
}

/** What is missing, as notes: doctor's and `update`'s half. A machine's programs are no fault of the project, so never a problem. */
export function sayLsp(dir: string, { log = console.log, env = process.env }: LspOptions = {}): void {
  const notice = lspNotice(gapsOf(dir, env), kitCommand(dir));
  if (notice) log(`  note: ${notice.replaceAll('\n', '\n  ')}`);
}

/** `lsp` says; `lsp install` installs the plugins and their programs, and exits 1 while anything is still missing. */
export function lspCommand(dir: string, sub: string | undefined, { log = console.log, env = process.env, run = runIt }: LspOptions = {}): number {
  if (sub !== undefined && sub !== 'install') throw new Error('use `lsp` or `lsp install`');
  if (sub === 'install') {
    for (const gap of gapsOf(dir, env)) {
      if (gap.needsPlugin) installPlugin(gap, dir, run, log);
      if (!gap.needsBinary || gap.install === null || gap.offPath !== null) continue;
      log(`  ${gap.server.language}: ${gap.install}`);
      if (!run(gap.install, dir, env)) log(`  ${gap.server.language}: that command failed; ${gap.server.binary} is still missing`);
    }
  }
  const left = gapsOf(dir, env);
  log(lspNotice(left, kitCommand(dir)) || 'language servers: every language this project uses has one, or has too few files to need one');
  return left.length && sub === 'install' ? 1 : 0;
}
