// chip-search: looks a chip, a machine or a question up in the reference library before anything is read, found or converted
// again (the user, 2026-11-13). The library owns its search (tools/search.mjs: Atlas first, when MONGODB_URI is set for it
// and the cluster answers; its files otherwise); this tool finds the library and hands the question over, so the kit carries
// no database driver.
//   node .claude/tools/chip-search.mjs "dual JFET op amp" | --part MC6809 | --similar TL072 [--kind K] [--brand B] [--model M]
// Then it reads the library's other worktrees and unmerged branches for the same words (library-open-work.mts, KWB-477).
// The library is REFERENCE_LIBRARY, else ~/projects/reference-library. Exit 4 when there is none here, with how to get it.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { isMain } from '../hooks/lib/hook-log.mts';
import { openWork, said, termsOf } from './library-open-work.mts';

/** Where the library is on this machine, or null. */
export function libraryDir(env: NodeJS.ProcessEnv = process.env, home: string = homedir()): string | null {
  const dir = env.REFERENCE_LIBRARY || join(home, 'projects', 'reference-library');
  return existsSync(join(dir, 'tools', 'search.mjs')) ? dir : null;
}

export function main(args: readonly string[], env: NodeJS.ProcessEnv = process.env): number {
  const dir = libraryDir(env);
  if (!dir) {
    process.stderr.write(`chip-search: no reference library at ${env.REFERENCE_LIBRARY || '~/projects/reference-library'}. Clone it (git clone https://github.com/TheDecipherist/reference-library ~/projects/reference-library, the token by name) or set REFERENCE_LIBRARY; until then, nothing is known to be converted already.\n`);
    return 4;
  }
  const run = spawnSync(process.execPath, [join(dir, 'tools', 'search.mjs'), ...args], { stdio: 'inherit', env });
  // KWB-477: the library's main is not all of it: every worktree and every unmerged branch is read too, and a hit there is said not to be on main
  const open = openWork(dir, termsOf(args), env as NonNullable<Record<string, string | undefined>>);
  if (open) process.stdout.write(said(open));
  return run.status ?? 1;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
