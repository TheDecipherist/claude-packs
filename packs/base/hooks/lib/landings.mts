// landings: the one reader of a landing (a merge into a trunk of a ref that is not one, and the checkout it lands in) for every gate
// that judges one: look-gate, cpu-gate, app-proof. Moved out of look-gate.mts (KWB-411): the other two imported the hook itself, so a
// project holding look-gate back got gates that crashed as they loaded; a hook imports only lib/.
//   landingsOf(event, ctx) -> [{ root, ref }]      MERGE: a `git merge` in a command
import { join, resolve } from 'node:path';
import { checkoutBranch } from './git-state.mts';
import { checkoutRoot, folderAt } from './project.mts';
import { isTrunkBranch, refIsTrunk } from './trunk.mts';
import type { HookContext, HookEvent } from './types.d.mts';

/** A landing: `git merge <branch>`, its -C folder in group 1 and its branch in group 3 (look-gate, cpu-gate and app-proof judge one). */
export const MERGE = /(?:^|[;&|\n]\s*)git\s+(?:-C\s+(\S+)\s+)?merge\s+((?:-\S+\s+)*)([\w./-]+)\s*(?=$|[;&|\n])/g;

/** Each landing a command makes: a merge into a trunk, of a ref that is not a trunk, with the checkout it lands in. The one reader
 *  of a landing for every gate that judges one (look-gate, cpu-gate). */
export function landingsOf(event: HookEvent, ctx: HookContext): { root: string; ref: string }[] {
  const cwd = event.cwd ?? ctx.cwd;
  const out: { root: string; ref: string }[] = [];
  const command = event.tool_input?.command ?? '';
  for (const m of command.matchAll(MERGE)) {
    // the folder the merge runs in: a `cd` before it moves it, and `-C` names one from there (KWB-401)
    const here = folderAt(command, m.index, cwd, ctx.env.HOME);
    const root = checkoutRoot(ctx.projectDir, join(m[1] ? resolve(here, m[1]) : here, 'x'), ctx.cwd);
    const ref = m[3] ?? '';
    if (isTrunkBranch(root, ctx.env, checkoutBranch(root, ctx.env)) && !refIsTrunk(root, ctx.env, ref)) out.push({ root, ref });
  }
  return out;
}
