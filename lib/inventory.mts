// `inventory`: every hook, check, rule and skill of every installed pack, against what the project runs (KWB-610): a pack listed
// in the lock can still have pieces held back, and nothing showed which.
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { readText, slash } from '../packs/base/hooks/lib/files.mts';
import { readLayout } from '../packs/base/hooks/lib/layout.mts';
import type { Logger } from '../packs/base/hooks/lib/types.d.mts';
import { resolveConfig } from './configs.mts';
import { unanswered } from './held.mts';
import { isRegistered } from './hook-proof.mts';
import { readLock } from './manifest.mts';
import { availablePacks, isDisabled, packRoot, planFiles, readPack } from './packs.mts';

const PIECE = /^(?:hooks\/[\w-]+\.(?:mjs|py)|checks\/[\w-]+\.json|rules\/[\w-]+\.md|skills\/[^/]+\/SKILL\.md)$/;
const RUNNERS: ReadonlySet<string> = new Set(['hooks/run-hooks.mjs', 'hooks/resident.mjs']);   // started by settings, not judges

export function inventory(projectDir: string, log: Logger): number {
  const lock = readLock(join(projectDir, '.claude'));
  const layout = readLayout(projectDir);
  const stock = new Set(availablePacks());
  const settings = readText(join(projectDir, '.claude', 'settings.json')) ?? '';
  const leftOut = new Set(resolveConfig({ named: null, layout, packs: lock.packs }).config.leaveOut ?? []);
  const declined = (layout as unknown as { declined?: Record<string, string> }).declined ?? {};
  const held = new Set(unanswered(projectDir).map((h) => h.piece));
  let off = 0;
  let open = 0;
  for (const name of (lock.installed ?? lock.packs).filter((p) => stock.has(p))) {
    const rows: string[] = [];
    let pieces = 0;
    const optIn = new Set(readPack(name).optIn ?? []);
    for (const { src, rel } of planFiles(name, { folders: layout.folders })) {
      const piece = slash(relative(packRoot(name), src));
      if (!PIECE.test(piece)) continue;
      pieces += 1;
      const there = existsSync(join(projectDir, rel));
      const unrun = there && piece.startsWith('hooks/') && !RUNNERS.has(piece) && !isRegistered(projectDir, settings, piece.slice('hooks/'.length));
      if (there && !unrun) continue;
      // a rule that states a hook's law is held or left out with its hook
      const hookName = piece.startsWith('rules/') ? /^# hook:\s*(\S+)/m.exec(readText(src) ?? '')?.[1] : undefined;
      const of = hookName ? `hooks/${hookName}` : piece;
      const answered = declined[of] ? `declined: ${declined[of]}` : isDisabled(layout, of) ? 'disabled in layout.json'
        : leftOut.has(of) ? 'left out by the configuration' : optIn.has(of) ? 'opt-in, not enabled' : null;
      const why = unrun ? 'installed, but no settings entry runs it' : answered ?? (held.has(of) ? (hookName ? `held back with ${of}` : 'held back') : 'not installed');
      if (!answered) open += 1;
      rows.push(`  ${piece}: ${why}`);
    }
    off += rows.length;
    log(`${name}: ${pieces} pieces, ${rows.length} not running`);
    rows.forEach((r) => log(r));
  }
  log(`${off} piece(s) not running, ${open} of them with no answer${open ? ': `update --all` brings them, or decline each in layout.json' : ''}`);
  return open ? 1 : 0;
}
