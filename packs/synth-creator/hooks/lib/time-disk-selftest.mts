// time-guard's disk floor, planted (KWB-551): a worktree whose scratch holds 2 GB as a planted `du` reports it, a volume under the
// floor (a figure the case hands in), and the hook's own scan run through the runner's flag.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { scratchProject } from './selftest.mts';
import { DEFAULTS } from './time-findings.mts';
import { placeOf } from './time-state.mts';
import type { GuardState } from './time-state.mts';
import type { RunOptions } from '../time-guard.mts';
import type { HookEvent, VerdictRow } from './types.d.mts';

type Run = (event: HookEvent, opts: RunOptions) => string[];

export function diskRows(rows: VerdictRow[], hookFile: string, run: Run): void {
  const dir = scratchProject();
  const scratch = join(dir, '.claude/worktrees/probes/out/scratch');
  mkdirSync(scratch, { recursive: true });
  writeFileSync(join(dir, '.claude/worktrees/probes/.git'), 'gitdir: planted\n');
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'du'), '#!/bin/sh\nshift\nfor p in "$@"; do printf "2000000\\t%s\\n" "$p"; done\n', { mode: 0o755 });
  const place = placeOf(dir, { TMPDIR: dir, PATH: `${bin}:${process.env['PATH'] ?? ''}` });
  const st: GuardState = {};
  const call = (now: number, free: number, floorGb?: number): string =>
    run({ hook_event_name: 'PostToolUse' }, { place, cfg: { ...DEFAULTS, ...(floorGb === undefined ? {} : { diskFloorGb: floorGb }) }, self: hookFile, sessionPid: 0, now, state: st, rows: [], free }).join('\n');
  rows.push(['disk: above the floor nothing is said', call(5000, 200e9), '']);
  rows.push(['disk: a floor of 0 is off', call(5000, 1e9, 0), '']);
  rows.push(['disk: under the default floor of 100 GB it is said at once', call(5000, 40e9).includes('40.0 GB free, under the floor of 100 GB'), true]);
  for (let i = 0; i < 60 && !existsSync(join(place.stateDir, 'disk.json')); i++) spawnSync('sleep', ['0.25']);
  const named = call(5030, 40e9);
  rows.push(['disk: the detached sizes land and name the planted worktree\'s folder', named.includes('.claude/worktrees/probes/out 2.0 GB'), true]);
  rows.push(['disk: said once, not at every call', call(5060, 40e9), '']);
  rows.push(['disk: a lower floor of the project\'s own is kept', call(9000, 40e9, 30), '']);
}
