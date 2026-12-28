// time-guard's disk floor (KWB-551: a project's runs filled a 1.9 TB disk twice in a day, and every command then failed). Each event
// asks the volume its free space (one statfs); under the floor the caller is told, with the largest out/ and build/ folders of the
// project and its worktrees. Sizing them is a `du`, so it runs in a process of its own, at most every DISK.scanEveryMin, and its
// sizes are kept in disk.json beside the hook's state. It warns, it never blocks.
//   layout.json "guards": { "disk": { "floorGb": 100 } }   0 turns it off
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, statfsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { folderSizes, gigabytes, listWorktrees } from './disk.mts';
import { readJson, writeJson } from './json.mts';
import { LIMITS } from './time-findings.mts';
import type { GuardState, Place } from './time-state.mts';

export const DISK = { floorGb: 100, scanEveryMin: 10, listed: 5, leastBytes: 5e8 } as const;

/** The sizes as last read: when, in seconds since the epoch, and each folder from the project's root with its bytes, largest first. */
export interface DiskScan { at: number; folders: [folder: string, bytes: number][] }

const scanFile = (place: Place): string => join(place.stateDir, 'disk.json');

function freeBytes(dir: string): number | null {
  try { const s = statfsSync(dir); return s.bavail * s.bsize; } catch { return null; }
}

/** The scan itself, run by `--scan-disk`: out/ and build/ of the main checkout and of each worktree. */
export function scanDisk(place: Place, now: number): number {
  const paths = [place.projectRoot, ...listWorktrees(place.projectRoot)].flatMap((tree) => [join(tree, 'out'), join(tree, 'build')]).filter((p) => existsSync(p));
  const folders = [...folderSizes(paths, place.env)].filter(([, bytes]) => bytes >= DISK.leastBytes).sort((a, b) => b[1] - a[1])
    .slice(0, DISK.listed).map(([path, bytes]): [string, number] => [relative(place.projectRoot, path), bytes]);
  try { mkdirSync(place.stateDir, { recursive: true }); writeJson(scanFile(place), { at: now, folders } satisfies DiskScan); } catch { /* a full disk: next time */ }
  return 0;
}

/** What the guard says of the disk now: nothing above the floor; under it, at most every LIMITS.repeat minutes, and again when new
 *  sizes land. `free` is a selftest's own figure; `self` is the hook's file, started with `--scan-disk`. */
export function diskFindings(place: Place, st: GuardState, opts: { floorGb?: number | undefined; now: number; self: string; free?: number | undefined }): string[] {
  const floor = opts.floorGb ?? DISK.floorGb;
  const free = floor > 0 ? opts.free ?? freeBytes(place.projectRoot) : null;
  if (free === null || free >= floor * 1e9) return [];
  const { now } = opts;
  const scan = readJson<DiskScan>(scanFile(place));
  const stale = !scan || now - scan.at >= DISK.scanEveryMin * 60;
  if (stale && now - Number(st['diskAsked'] ?? 0) >= DISK.scanEveryMin * 60) {
    st['diskAsked'] = now;
    try { spawn(process.execPath, [opts.self, '--scan-disk'], { cwd: place.projectRoot, detached: true, stdio: 'ignore', env: { ...place.env } }).unref(); } catch { /* next time */ }
  }
  const newSizes = scan !== null && scan.at > Number(st['diskScanTold'] ?? 0);
  if (!newSizes && now - Number(st['diskTold'] ?? -Infinity) < LIMITS.repeat * 60) return [];
  st['diskTold'] = now;
  if (scan) st['diskScanTold'] = scan.at;
  const sizes = !scan ? 'its out/ and build/ folders are being sized, named at a later call'
    : scan.folders.length ? `the largest (sized ${Math.max(0, (now - scan.at) / 60).toFixed(0)} min ago): ${scan.folders.map(([f, b]) => `${f} ${gigabytes(b)}`).join(', ')}`
      : 'no out/ or build/ folder of this project is large: look outside it';
  return [`the disk is filling: ${gigabytes(free)} free, under the floor of ${floor} GB (layout.json guards.disk.floorGb); ${sizes}. ` +
    'Clear what nothing needs before it is full; `node .claude/tools/kit.mjs worktree prune-builds --dry-run` lists the build trees of landed worktrees'];
}
