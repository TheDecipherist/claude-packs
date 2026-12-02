// Rigs for the build slice's corpus cases: what a tool prints, for a case to judge by the `call` kind.
import { main as verdictMain } from '../../packs/base/tools/test-verdict.mts';
import { readText } from '../../packs/base/hooks/lib/files.mts';
import { join } from 'node:path';

/** test-verdict run in `dir` with these arguments: what it logged, then the run's own output it kept in last-test.log. */
export function verdictOutput(args: readonly string[], dir: string): string {
  const said: string[] = [];
  verdictMain(args, dir, (line) => { said.push(line); });
  return `${said.join('\n')}\n${readText(join(dir, '.claude/state/last-test.log')) ?? ''}`;
}
