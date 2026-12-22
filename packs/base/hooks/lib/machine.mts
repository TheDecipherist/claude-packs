// What a machine needs before work starts on a project (KWB-487: a session on a machine without Go wrote "looks good apart from
// Go" and went on, and nothing stopped it): Go, always, and a working language server for each language the project has enough
// of. Looked for without running anything, so a hook may ask on every call: PATH first, then the folders the kit's own install
// writes (~/.local/go/bin, and ~/go/bin where `go install` puts gopls), which a session started before the install has not got on
// its PATH yet.
//   KIT_GO_DIR                 where `machine install` puts Go, under the home folder
//   SUPPORTED                  the platforms the kit installs Go on (go.dev's archives for macOS and Linux)
//   goFound(env)               the go program: its file, and whether PATH has it; null when the machine has none
//   goPath(env)                the folders Go and the programs `go install` writes live in, for a PATH that must reach them
//   machineGaps(files, where)  one line per thing missing; [] when the machine is ready
import { homedir } from 'node:os';
import { join } from 'node:path';
import { goBins, holds, installable, lacks, lspGaps, onPath } from './lsp.mts';
import type { LspWhere } from './lsp.mts';
import type { Env } from './types.d.mts';

export const KIT_GO_DIR = join('.local', 'go');
export const SUPPORTED: ReadonlySet<string> = new Set(['darwin', 'linux']);

const homeOf = (env: Env): string => env['HOME'] || homedir();
/** The folders the go program may be in off PATH: the kit's own install, then GOROOT's. */
const goHomes = (env: Env): string[] => [join(homeOf(env), KIT_GO_DIR, 'bin'), ...(env['GOROOT'] ? [join(env['GOROOT'], 'bin')] : [])];
/** Go's own folder (the kit's install) and where `go install` writes: what the PATH block in the shell profiles adds. */
export const goPath = (env: Env): string[] => [join(homeOf(env), KIT_GO_DIR, 'bin'), ...goBins(env)];

export interface GoFound { file: string; onPath: boolean }

/** The go program this machine has: on PATH, or in a folder of its own that PATH lacks (installed, not yet on this session's PATH). */
export function goFound(env: Env): GoFound | null {
  const dir = onPath('go', env);
  if (dir !== null) return { file: join(dir, 'go'), onPath: true };
  const off = goHomes(env).find((d) => holds(d, 'go'));
  return off === undefined ? null : { file: join(off, 'go'), onPath: false };
}

/** One line per thing this machine lacks for the project; [] when it is ready. A program installed where this session's PATH does
 *  not reach yet is not missing: the PATH block reaches it from the next session, and `machine` says so. */
export function machineGaps(files: readonly string[], where: LspWhere): string[] {
  const go = goFound(where.env) === null ? ['Go: the go toolchain'] : [];
  return [...go, ...lspGaps(files, where).filter(installable).map((g) => `${g.server.language}: ${lacks(g)}`)];
}
