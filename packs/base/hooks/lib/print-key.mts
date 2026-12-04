// print-key: a report's "code" key, asked for by hand, `node .claude/hooks/<hook>.mjs --key <name>`: the key of the code a look or a
// proof names, as the working tree holds it (look-key.mts). look-gate and app-proof each had this whole function (KWB-408's scan,
// once it ran again, counted the copy); each now passes only how it finds a name and what it says when none is found.
//   printKey(args, find, missing) -> the exit code; the key, or the missing line, written as the hook's verdict
import { join } from 'node:path';
import { contextOf, writeVerdict } from './hook-log.mts';
import { workingKey } from './look-key.mts';
import { checkoutRoot } from './project.mts';
import type { HookContext, Look } from './types.d.mts';

/** How a hook finds the look (or the proof, as a look) named `name` in the checkout at `root`. */
export type FindLook = (root: string, ctx: HookContext, name: string) => Look | undefined;

/** Prints the working key of the look `find` gives for the name after `--key`, or `missing(name)` and exit 1 when it gives none. */
export function printKey(args: readonly string[], find: FindLook, missing: (name: string) => string): number {
  const ctx = contextOf();
  const name = String(args[args.indexOf('--key') + 1]);
  const root = checkoutRoot(ctx.projectDir, join(ctx.cwd, 'x'), ctx.cwd);
  const look = find(root, ctx, name);
  const verdict = look
    ? { code: 0, stdout: `${workingKey(root, ctx.env, look)}\n`, stderr: '' }
    : { code: 1, stdout: '', stderr: `${missing(name)}\n` };
  writeVerdict(verdict);
  return verdict.code;
}
