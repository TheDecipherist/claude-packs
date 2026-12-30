// bug-say: what the two bug-index hooks tell about a match (KWB-448, KWB-449): the earlier entry, its prevention, and what that means
// for this project's installed kit (its lock's `kitCommit` against the commit the kit fixed it in): so a fix the kit has is never
// applied again, and a fix the kit has only in a newer commit is brought by `update`, never remade by hand.
import { join } from 'node:path';
import { kitState } from './bug-index.mts';
import { notRunning } from './bug-running.mts';
import type { Match } from './bug-index.mts';
import { readJson } from './json.mts';
import type { Env, Lock } from './types.d.mts';

const UPDATE = '`npx --no-install @thedecipherist/claude-packs update` on a branch';

/** One match as a line, and the instruction it carries. */
export function describe(m: Match, root: string, env: Env): string {
  const e = m.entry;
  const head = `- ${e.project}/${e.id} [${e.status}], score ${m.score.toFixed(2)}, shared: ${m.shared.join(' ')}. ${e.symptom.slice(0, 110).trim()}${e.symptom.length > 110 ? '...' : ''}`;
  const kind = e.prevention.split(':')[0]?.trim();
  if (kind === 'kit') {
    const off = notRunning(e.prevention, root);
    if (off.length) return `${head}\n  prevention: ${e.prevention}. NOT RUNNING HERE: the kit prevents this with ${off.join(', ')}, but this project does not run it: switch it on with \`node .claude/tools/kit.mjs update --all\` (or name it in "enable" in .claude/layout.json) before the first write.`;
    const lock = readJson<Partial<Lock>>(join(root, '.claude', 'claude-packs.lock.json'))?.kitCommit;
    const state = kitState(e.prevention, root, env);
    const said = { present: 'This project\'s installed kit has it: do not apply the fix again; if it did not hold, the hook did not fire or this is a different case, and that is the lesson.',
      newer: `The fix is newer than this project's installed kit (${typeof lock === 'string' ? lock.slice(0, 8) : 'no commit kept'}): update the kit (${UPDATE}) instead of applying it again by hand.`,
      unknown: `Whether this project's kit has it cannot be read (no kit checkout or no commit kept): update the kit (${UPDATE}) and look again before applying it by hand.` }[state];
    return `${head}\n  prevention: ${e.prevention}. ${said}`;
  }
  if (kind === 'project') return `${head}\n  prevention: ${e.prevention} (kept in ${e.project}, not in the kit): read it before doing this again.`;
  if (kind === 'none') return `${head}\n  prevention: ${e.prevention}.`;
  return `${head}\n  prevention: open. Nothing prevents it yet: if this is the second time, make one (the skill learn-as-you-go).`;
}
