// A rebuild's work order says, before the run, what the machine has that the plug-in never builds (KWB-560): the rebuild
// template's "The exclusions." section, a table | part | on the machine | in the plug-in | why |, read by the same judge as
// the speed-plan-first hook, so the order and the hook can never disagree about a row.
//   exclusionsOrderRefusals(dir, orderText) -> workorder check's refusals: in a rebuild (a reproduction, or the
//   reverse-engineering pack installed), an order with no exclusions section, or one whose table has a row with no part, no fate
//   from the list, no why, or a part twice.
import { join } from 'node:path';
import { planFaults } from '../packs/audio-core/hooks/lib/speed-plan-judge.mts';
import { readLock } from './manifest.mts';
import { instrumentKind } from './reproduction-law.mts';

/** The section's first words, as the rebuild template writes them. */
export const EXCLUSIONS_HEAD = '**The exclusions.**';

/** The order's exclusions section: from its head to the next bold paragraph head, the next step or a rule line. */
export function exclusionsOf(text: string): string | null {
  const at = text.indexOf(EXCLUSIONS_HEAD);
  if (at < 0) return null;
  const rest = text.slice(at + EXCLUSIONS_HEAD.length);
  const end = rest.search(/\n(?:\*\*[A-Z][^*\n]*\.\*\*|## |---\s*\n|<constraints>)/);
  return end < 0 ? rest : rest.slice(0, end);
}

const rebuild = (dir: string): boolean => instrumentKind(dir) === 'reproduction'
  || readLock(join(dir, '.claude')).packs.includes('reverse-engineering');

/** The refusals the exclusions law adds to `workorder check`. */
export function exclusionsOrderRefusals(dir: string, text: string): string[] {
  if (!rebuild(dir)) return [];
  const section = exclusionsOf(text);
  if (section === null) {
    return [`the order has no exclusions section (${EXCLUSIONS_HEAD}): a rebuild says before the run what the machine has that the `
      + 'plug-in never builds, one row a part, from the rear panel, the connections page and the block diagram (build-only-what-the-plugin-plays)'];
  }
  return planFaults(section).map((f) => `the exclusions: ${f}`);
}
