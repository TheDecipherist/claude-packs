// claude-packs machine [install]: what this machine needs for the project (Go, always, and a working language server for each of
// its languages) and, with `install`, getting it and proving it (KWB-487). The proof runs things, never only finds files: a new
// login and interactive shell must find each program by PATH alone and the go installed first, Go must build a module, and the
// hook proxy must pass its own selftest. `init` and `update` run the install; the `toolchain-ready` hook refuses work until it is
// done. Where ccache is installed, its shared settings are set too (lib/ccache-setup.mts). CLAUDE_PACKS_MACHINE=off (the kit's tests, a build machine) leaves the machine alone, and an install then adds the plugins only.
import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { scratchDir } from '../packs/base/hooks/lib/files.mts';
import { languagesOf, onPath } from '../packs/base/hooks/lib/lsp.mts';
import type { LspServer } from '../packs/base/hooks/lib/lsp.mts';
import { goFound, goPath, machineGaps, SUPPORTED } from '../packs/base/hooks/lib/machine.mts';
import type { Env, Logger } from '../packs/base/hooks/lib/types.d.mts';
import { proxyProblems } from './doctor-proxy.mts';
import { ccacheSetup } from './ccache-setup.mts';
import { installGo, webFetcher } from './go-install.mts';
import type { Fetcher } from './go-install.mts';
import { kitCommand } from './kit-command.mts';
import { lspAtInit, lspCommand, mainOf } from './lsp-cli.mts';
import type { RunCommand } from './lsp-cli.mts';
import { filesOf } from './project-files.mts';
import { cachedBinary, hostTarget } from './proxy-binary.mts';
import { proveOnPath, SYSTEM_PATH, writePathBlock } from './shell-profile.mts';

export interface MachineOptions { log?: Logger; env?: Env; run?: RunCommand; fetcher?: Fetcher; shells?: readonly string[] }
const SECONDS = 120;

/** Go builds a one-file module in a scratch folder: the toolchain works, not only exists. */
function goBuilds(go: string, env: Env): string | null {
  const dir = scratchDir('cp-go-build-');
  writeFileSync(join(dir, 'go.mod'), 'module probe\n\ngo 1.21\n');
  writeFileSync(join(dir, 'main.go'), 'package main\n\nimport "fmt"\n\nfunc main() { fmt.Println("ok") }\n');
  const r = spawnSync(go, ['build', '-o', 'probe', '.'], { cwd: dir, encoding: 'utf8', timeout: SECONDS * 1000, env: { ...env, GOTOOLCHAIN: 'local', GOFLAGS: '' } });
  return r.status === 0 && existsSync(join(dir, 'probe')) ? null : `go build of a one-file module failed: ${(r.stderr || r.error?.message || '').trim()}`;
}

/** The hook proxy's binary for this machine is in the cache and passes its selftest, where the project runs hooks through it. */
function proxyWorks(dir: string, env: Env, log: Logger): string[] {
  if (!existsSync(join(dir, '.claude/hooks/bin/hook-proxy'))) return [];
  const target = hostTarget();
  const binary = target === null ? null : cachedBinary(env, target);
  if (binary === null || !existsSync(binary)) return [`no hook proxy binary for this machine (${binary ?? `${process.platform}-${process.arch}`}): run the kit's update`];
  return proxyProblems(dir, env, log, true);
}

/** The language server programs a new shell must find by PATH: for each of the project's languages, the first of its rows whose
 *  program is on PATH now. A language served by a program inside the project (the kit's TypeScript one) needs none. */
function serverPrograms(dir: string, env: Env): string[] {
  const rows = languagesOf(filesOf(dir, env), dir)
    .filter((l) => !l.rows.some((r) => r.binary.includes('/') && existsSync(join(dir, r.binary))))
    .map((l) => l.rows.find((r) => onPath(r.binary, env) !== null) ?? l.rows[0])
    .filter((r): r is LspServer => r !== undefined && !r.binary.includes('/'));
  return [...new Set(rows.map((r) => r.binary))];
}

/** `machine install`: Go, the language servers, the PATH block (Go's folders first, the servers' after), then every proof; 0 when
 *  all hold, 1 with each problem said. */
export async function machineInstall(dir: string, { log = console.log, env = process.env, run, fetcher = webFetcher, shells }: MachineOptions = {}): Promise<number> {
  if (!SUPPORTED.has(process.platform)) { log(`  machine: the kit installs Go on macOS and Linux only, not ${process.platform}`); return 1; }
  const go = await installGo({ env, log, fetcher });
  const now: Env = { ...env, PATH: [join(go.goroot, 'bin'), ...goPath(env), env['PATH'] ?? ''].join(delimiter) };
  lspCommand(dir, 'install', { log, env: now, ...(run ? { run } : {}) });
  const servers = serverPrograms(dir, now);
  // a server's folder joins the block unless a shell has it anyway: a system folder, or one of Go's the block names already
  const skip = new Set([...SYSTEM_PATH.split(delimiter), ...goPath(env)]);
  const serverDirs = [...new Set(servers.map((p) => onPath(p, now)).filter((d): d is string => d !== null && !skip.has(d)))];
  const written = writePathBlock(goPath(env), env, shells, serverDirs);
  log(`  PATH: ${[...goPath(env), ...serverDirs].join(', ')} in ${written.join(', ')}`);
  ccacheSetup(dir, { env: now, log });   // the shared compiler cache every worktree builds through (KWB-581)
  const where = { projectDir: dir, mainDir: mainOf(dir, now), env: now };
  const problems = [
    ...machineGaps(filesOf(dir, now), where).map((g) => `still missing: ${g}`),
    ...[goBuilds(join(go.goroot, 'bin', 'go'), now)].filter((p): p is string => p !== null),
    ...proveOnPath(['go', ...servers], env, go.version, shells),
    ...proxyWorks(dir, now, log),
  ];
  for (const p of problems) log(`  FAILED: ${p}`);
  if (problems.length) return 1;
  const proxy = existsSync(join(dir, '.claude/hooks/bin/hook-proxy')) ? ', the hook proxy passes its selftest' : '';
  log(`  machine: ready (Go ${go.version} builds a module, every program found by PATH in a new shell${proxy})`);
  if (goFound(env)?.onPath !== true) log('  restart Claude Code from a new terminal to use Go from PATH (until then the kit finds it in ~/.local/go)');
  return 0;
}

/** `machine` alone: what is missing, and the command that installs it; 1 while anything is. */
export function machineReport(dir: string, { log = console.log, env = process.env }: MachineOptions = {}): number {
  const gaps = machineGaps(filesOf(dir, env), { projectDir: dir, mainDir: mainOf(dir, env), env });
  if (gaps.length === 0) { log(`machine: ready (go at ${goFound(env)?.file})`); return 0; }
  log(`machine: this machine lacks\n${gaps.map((g) => `  - ${g}`).join('\n')}\nInstall and prove it: ${kitCommand(dir)} machine install`);
  return 1;
}

export function machineCommand(dir: string, sub: string | undefined, options: MachineOptions = {}): number | Promise<number> {
  if (sub === undefined) return machineReport(dir, options);
  if (sub === 'install') return machineInstall(dir, options);
  throw new Error('use `machine` or `machine install`');
}

/** `init`'s and `update`'s step: the machine install, or the plugins alone where CLAUDE_PACKS_MACHINE=off. */
export async function machineAtInstall(dir: string, options: MachineOptions = {}): Promise<number> {
  const env = options.env ?? process.env;
  if (env['CLAUDE_PACKS_MACHINE'] === 'off') { lspAtInit(dir, { env, ...(options.log ? { log: options.log } : {}), ...(options.run ? { run: options.run } : {}) }); return 0; }
  try {
    return await machineInstall(dir, options);
  } catch (e) {
    (options.log ?? console.log)(`  FAILED: the machine install: ${e instanceof Error ? e.message : String(e)}`);
    return 1;
  }
}
