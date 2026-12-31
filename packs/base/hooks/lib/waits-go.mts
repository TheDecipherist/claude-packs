// waits-go: the Go reader of waits (lib/waits.mts). Its program (waits-go-source.mts) is built once per version of its
// source with the machine's own go (the one toolchain-ready installs), into the system temp folder, named by the source's
// SHA-256, then run for every judgement: a run is a few milliseconds, the build a second or two once.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { put } from './files.mts';
import { goFound } from './machine.mts';
import type { Env } from './types.d.mts';
import { GO_WAITS } from './waits-go-source.mts';
import type { Found, Wait, WaitReader } from './waits.mts';
import { withFix } from './waits.mts';

const FIXES = {
  loop: 'start a goroutine per item and wait once: a `sync.WaitGroup`, or `errgroup.Group` with `SetLimit` for a bound',
  row: 'start both in goroutines (an `errgroup.Group`), then `Wait()` once',
  test: 'call `t.Parallel()` first, so `go test` runs it beside the others',
  command: 'run the work at once',
} as const;

/** The built reader for this version of its source, built now when it is missing; null when the machine has no go. */
export function goWaitsProgram(env: Env): string | null {
  const dir = join(tmpdir(), `claude-packs-waits-go-${createHash('sha256').update(GO_WAITS).digest('hex').slice(0, 16)}`);
  const exe = join(dir, 'waits');
  if (existsSync(exe)) return exe;
  const go = goFound(env);
  if (go === null) return null;
  put(join(dir, 'main.go'), GO_WAITS);
  const part = `${exe}.${String(Date.now())}.part`;   // two judges building at once each rename a whole program
  const r = spawnSync(go.file, ['build', '-o', part, 'main.go'], { cwd: dir, encoding: 'utf8', env: { ...env, GO111MODULE: 'off' } });
  if (r.status !== 0) return null;
  renameSync(part, exe);
  return exe;
}

/** The candidate waits of each Go source, or null when the reader cannot be built or run here. */
export function goWaits(sources: readonly string[], env: Env): Wait[][] | null {
  if (sources.length === 0) return [];
  const exe = goWaitsProgram(env);
  if (exe === null) return null;
  const r = spawnSync(exe, [], { input: JSON.stringify(sources), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0 || r.error) return null;
  return (JSON.parse(r.stdout) as Found[][]).map((found) => withFix(found, FIXES));
}

export const goReader: WaitReader = { name: 'Go', exts: ['.go'], read: goWaits };
