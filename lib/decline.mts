// decline: a pack the project was told it needs and does not want, remembered with why, so it is never said again.
//   claude-packs decline <pack> "<why>"
import { join } from 'node:path';
import { ensureDir } from '../packs/base/hooks/lib/files.mts';
import { readJson, writeJson } from '../packs/base/hooks/lib/json.mts';
import { CATALOG } from '../packs/base/hooks/lib/needs-catalog.mts';
import { DECLINED } from '../packs/base/hooks/lib/needs.mts';
import type { Logger } from '../packs/base/hooks/lib/types.d.mts';

export function declineCommand(dir: string, pack: string | undefined, why: string | undefined, log: Logger): number {
  if (!pack || !CATALOG.packs[pack] || !why?.trim()) {
    log(`usage: claude-packs decline <pack> "<why>"${pack && !CATALOG.packs[pack] ? ` (no pack named ${pack})` : ''}`);
    return 2;
  }
  const path = join(dir, DECLINED);
  ensureDir(join(dir, '.claude'));
  writeJson(path, { ...readJson<Record<string, string>>(path), [pack]: why.trim() });
  log(`declined ${pack}: ${why.trim()} (${DECLINED}; commit it)`);
  return 0;
}
