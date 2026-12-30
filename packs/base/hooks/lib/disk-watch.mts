// The disk watch (KWB-590): a project whose build output passes `guards.disk.warnGb` (150) is said once a session, with the
// command that clears what is safe and what the largest folder is made of. Sizing a tree is slow, so a hook never does it: it
// reads the last measure and starts the next one behind itself. Both are kept in the user's cache folder.
//   watchDisk({ env, session, main })   the words to say, or '' (under the limit, not measured yet, or this session was told)
//   measure(main, env)                  sizes every checkout's build folders and keeps the answer
//   node disk-watch.mjs --measure <project>
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildFolders, causeLines } from './build-census.mts';
import { folderSizes, gigabytes, listWorktrees } from './disk.mts';
import { sha256 } from './hash.mts';
import { isMain } from './hook-log.mts';
import { readJson, writeJson } from './json.mts';
import { cacheDir } from './kit-fresh-look.mts';
import { diskConfig } from './reuse-pool.mts';
import type { Env } from './types.d.mts';

const STALE_MS = 6 * 60 * 60_000;
const ASKED_MS = 15 * 60_000;   // a measure that has not answered in this long is asked for again
const SESSIONS_KEPT = 50;

interface Seen { at?: number; asked?: number; bytes?: number; folders?: number; largest?: string; cause?: string[]; told?: string[] }

const fileOf = (main: string, env: Env): string => join(cacheDir(env), `disk-watch-${sha256(main).slice(0, 16)}.json`);

export function measure(main: string, env: Env, now = Date.now()): void {
  const folders = [main, ...listWorktrees(main)].flatMap(buildFolders);
  const sizes = folderSizes(folders, env, 900_000);
  const bytes = [...sizes.values()].reduce((sum, n) => sum + n, 0);
  const largest = [...sizes].sort((a, b) => b[1] - a[1])[0];
  mkdirSync(cacheDir(env), { recursive: true });
  const kept = readJson<Seen>(fileOf(main, env)) ?? {};
  writeJson(fileOf(main, env), {
    at: now, bytes, folders: folders.length, told: kept.told ?? [],
    ...(largest ? { largest: `${relative(main, largest[0])} (${gigabytes(largest[1])})`, cause: bytes > diskConfig(main).warnGb * 1e9 ? causeLines(largest[0]) : [] } : {}),
  });
}

function behind(main: string, env: Env): void {
  spawn(process.execPath, [fileURLToPath(import.meta.url), '--measure', main], { detached: true, stdio: 'ignore', env: { ...env } }).unref();
}

export interface DiskWatch { env: Env; session: string; main: string; now?: number; start?: (main: string, env: Env) => void }

export function watchDisk({ env, session, main, now = Date.now(), start = behind }: DiskWatch): string {
  const file = fileOf(main, env);
  const seen = readJson<Seen>(file) ?? {};
  const due = now - (seen.at ?? 0) > STALE_MS && now - (seen.asked ?? 0) > ASKED_MS;
  const told = seen.told ?? [];
  const limit = diskConfig(main).warnGb * 1e9;
  const say = (seen.bytes ?? 0) > limit && !told.includes(session);
  if (!due && !say) return '';
  mkdirSync(cacheDir(env), { recursive: true });
  writeJson(file, { ...seen, ...(due ? { asked: now } : {}), told: say ? [...told, session].slice(-SESSIONS_KEPT) : told });
  if (due) start(main, env);
  return say ? [`disk-watch: this project's build output is ${gigabytes(seen.bytes ?? 0)} in ${seen.folders} folder(s), over its limit of ` +
    `${gigabytes(limit)} (layout.json guards.disk.warnGb). The largest: ${seen.largest}. See what is safe to clear with ` +
    '`node .claude/tools/kit.mjs clean` (it deletes nothing; `--apply` does).', ...(seen.cause ?? [])].join('\n') : '';
}

if (isMain(import.meta.url)) {
  const [flag, project] = process.argv.slice(2);
  if (flag === '--measure' && project) measure(project, process.env);
}
