// ccache's own figures and config, and the size the kit recommends for it (KWB-581). Read by the watch (lib/ccache-watch.mts,
// called by compile-cache) and by `machine install` (lib/ccache-setup.mts).
//   sizeBytes("10.0 GB" | "5.0 GiB" | "100G")   ccache's size texts in bytes; -1 for anything else
//   recommendedBytes(free)                      a fifth of the disk's free space, at most 100 GB, rounded down
//   ccacheConfig(env)                           `ccache -p`: each key's value and where it was set; null with no ccache
//   ccacheFigures(env)                          `ccache --print-stats`: used, limit (0: none), cleanups, the cache folder
//   freeBytes(dir)                              the free space of the disk a folder is (or will be) on
import { execFileSync } from 'node:child_process';
import { existsSync, statfsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname } from 'node:path';
import type { Env } from './types.d.mts';

export const GB = 1e9;
export const MAX_RECOMMENDED = 100 * GB;

export interface CacheFigures { used: number; max: number; cleanups: number; dir: string }
export interface CacheSetting { value: string; origin: string }

export function sizeBytes(text: string): number {
  const m = /^\s*(\d+(?:\.\d+)?)\s*(?:([kMGT])(i?))?B?\s*$/.exec(text);
  if (!m) return -1;
  const power = m[2] === undefined ? 0 : 'kMGT'.indexOf(m[2]) + 1;
  return Number(m[1]) * (m[3] === 'i' ? 1024 : 1000) ** power;
}

/** A tens figure from 20 GB up, whole gigabytes under it: a size a person would type. */
export function recommendedBytes(free: number): number {
  const fifth = Math.min(free / 5, MAX_RECOMMENDED) / GB;
  return (fifth >= 20 ? Math.floor(fifth / 10) * 10 : Math.floor(fifth)) * GB;
}

function ccacheSays(args: readonly string[], env: Env): string | null {
  try {
    return execFileSync('ccache', [...args], { env: env as NodeJS.ProcessEnv, encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
}

export function ccacheConfig(env: Env): Map<string, CacheSetting> | null {
  const said = ccacheSays(['-p'], env);
  if (said === null) return null;
  const rows = [...said.matchAll(/^\((.*?)\) (\w+) = ?(.*)$/gm)];
  return new Map(rows.map((m) => [m[2] ?? '', { origin: m[1] ?? '', value: (m[3] ?? '').trim() }]));
}

export function ccacheFigures(env: Env): CacheFigures | null {
  const said = ccacheSays(['--print-stats'], env);
  if (said === null) return null;
  const stats = new Map(said.split('\n').map((l) => l.split('\t') as [string, string]));
  const used = Number(stats.get('cache_size_kibibyte'));
  if (!Number.isFinite(used)) return null;   // a ccache too old to give its figures: nothing to watch
  const config = ccacheConfig(env);
  const limit = stats.get('max_cache_size_kibibyte');
  const max = limit === undefined ? sizeBytes(config?.get('max_size')?.value ?? '') : Number(limit) * 1024;
  return { used: used * 1024, max: Math.max(max, 0), cleanups: Number(stats.get('cleanups_performed') ?? 0), dir: config?.get('cache_dir')?.value ?? '' };
}

export function freeBytes(dir: string): number {
  let at = dir || homedir();
  while (!existsSync(at) && dirname(at) !== at) at = dirname(at);
  const disk = statfsSync(at);
  return disk.bavail * disk.bsize;
}
