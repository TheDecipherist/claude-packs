// The emitted .mjs of a source is out of date when the checkout moved (a fast-forward) and nobody built: the picker and its tests
// would run the old code (KWB-465). tsc says so itself (`tsc -b --dry` compares the sources with its build info, never file times,
// which an unchanged emit leaves alone); the picker refuses with the command that fixes it.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import type { Env } from '../packs/base/hooks/lib/types.d.mts';

/** True when `tsc -b` would build something: the emitted files are older than the sources. */
export function buildIsStale(root: string, env: Env): boolean {
  const r = spawnSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-b', '--dry'], { cwd: root, env, encoding: 'utf8' });
  return r.status === 0 && /would build/.test(r.stdout);
}
