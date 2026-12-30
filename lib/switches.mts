// What an install switches on. Everything a pack holds is on (the user, 2026-12-30, KWB-626: "if a pack is added then all the
// packs things are ON by default not off so you have to make a real determination for what should be OFF"), in a new project
// and in one that already had the pack, at init, add and update alike. A piece is off only by a decision with its reason:
//   - the pack holds it off (pack.json "offByDefault": { "<piece>": "why" }; a custom pack's hooks too): on when "enable" names it;
//   - the project declines it (layout.json "declined": { "<piece>": "why" }); a decline with no reason is none.
// What the project already had stays as it is. `update` prints both lists before it changes anything.
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { slash } from '../packs/base/hooks/lib/files.mts';
import { toJson } from '../packs/base/hooks/lib/json.mts';
import type { Layout, Lock, Logger } from '../packs/base/hooks/lib/types.d.mts';
import { HOOK_FILE, packRoot, planFiles, readPack } from './packs.mts';
import { OLD_ASKS, readSettings } from './settings.mts';

/** What the lists of a switch hold: pack-relative paths, `hooks/<name>` or `checks/<name>.json`. */
export interface Switches { on: string[]; held: string[]; asks: string[] }   // asks: held with no decision; none since KWB-626

// A hook as a pack ships it (its emitted .mjs, or a Python hook: HOOK_FILE) or a lesson check.
const SWITCH = /^(?:hooks\/[\w-]+\.[a-z]+|checks\/[\w-]+\.json)$/;
const isSwitch = (packRel: string): boolean => SWITCH.test(packRel) && (packRel.startsWith('checks/') || HOOK_FILE.test(packRel));
const renamed = (d: string): string => (d === `hooks/${OLD_ASKS}` ? 'hooks/user-asks.mjs' : d);
const listed = (list: readonly string[] | undefined, packRel: string): boolean =>
  (list ?? []).map(renamed).some((d) => packRel === d || packRel.startsWith(`${d.replace(/\/$/, '')}/`));

/** The hooks and checks of the packs that switch on now, and those held back (a pack the project already had, a new item it
 *  did not name in "enable"). */
export function switches(projectDir: string, packNames: readonly string[], layout: Layout, lock: Lock): Switches {
  const hooks = toJson(readSettings(join(projectDir, '.claude')).hooks ?? {});
  const on: string[] = [];
  const held: string[] = [];
  const asks: string[] = [];
  // "declined": { "hooks/x.mjs": "why" }: an answer only with its reason (KWB-610)
  const declined = (layout as unknown as { declined?: Record<string, unknown> }).declined ?? {};
  for (const name of packNames) {
    const pack = readPack(name);
    const optIn = pack.optIn ?? [];
    const onByDefault = Array.isArray(pack['onByDefault']) ? (pack['onByDefault'] as readonly string[]) : []; // the law (pack.json "onByDefault"): on in every project, new or updated
    for (const { src, rel } of planFiles(name, layout)) {
      const packRel = slash(relative(packRoot(name), src));
      if (!isSwitch(packRel)) continue;
      // A hook counts as had under either of its names: a Node hook's Python forerunner (git-guard.py) is the same hook.
      const names = packRel.startsWith('hooks/') ? [packRel, packRel.replace(/\.(mjs|py)$/, '.py'), packRel.replace(/\.(mjs|py)$/, '.mjs')] : [packRel];
      if (packRel === 'hooks/user-asks.mjs') names.push(`hooks/${OLD_ASKS}`, `hooks/${OLD_ASKS.replace('.mjs', '.py')}`);
      const had = names.some((n) => lock.files[`.claude/${n}`] !== undefined || existsSync(join(projectDir, '.claude', n)) ||
        (n.startsWith('hooks/') && hooks.includes(`.claude/${n}`))) || lock.files[rel] !== undefined;
      if (had) continue;
      const refused = names.some((n) => String(declined[n] ?? '').trim() !== '');
      const chosen = !refused && (names.some((n) => listed(layout.enable, n)) || onByDefault.includes(packRel) || !optIn.includes(packRel));
      (chosen ? on : held).push(packRel);
    }
  }
  return { on, held, asks };
}

/** What `update` prints before it changes anything. */
export function reportSwitches({ on, held }: Pick<Switches, 'on' | 'held'>, log: Logger): void {
  if (on.length) log(`  switching on (new to this project): ${on.join(', ')}`);
  if (held.length) log(`  off, each by a decision with its reason (the pack's "offByDefault", or "declined" in .claude/layout.json; "enable" switches one on): ${held.join(', ')}`);
}
