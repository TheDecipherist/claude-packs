// The wrapper a refusal tells the user to run a heavy command through: only one the project has. buildq.mjs is synth-creator's
// tool and governed.mjs is base's, so a hook's advice never names a path without looking (KWB-390).
//   wrapperAdvice(projectDir, command) -> the advice's text: the command as the project's own wrapper runs it
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readLayout } from './layout.mts';

const TESTS: ReadonlySet<string> = new Set(['ctest', 'test', 'bench']);

/** Whether a heavy command runs tests (`ctest`, `go test`, `cargo test`) rather than builds. */
export const runsTests = (command: string): boolean => command.split(/\s+/).slice(0, 2).some((w) => TESTS.has(w));

/** How to run `command` through a wrapper the project has: buildq.mjs, else governed.mjs, else the layout's own build and
 *  test commands (named when it has them), else null: the project has no wrapper to name. */
export function wrapperAdvice(projectDir: string, command: string): string {
  const tools = join(projectDir, '.claude', 'tools');
  if (existsSync(join(tools, 'buildq.mjs'))) return `node .claude/tools/buildq.mjs ${command}`;
  if (existsSync(join(tools, 'governed.mjs'))) return `node .claude/tools/governed.mjs --for ${runsTests(command) ? 'test' : 'build'} -- ${command}`;
  const own = readLayout(projectDir).commands ?? {};
  const named = ['build', 'test'].filter((k) => own[k]).map((k) => `${k}: \`${own[k]}\``);
  return named.length ? `the project's own command (.claude/layout.json commands, ${named.join('; ')})` : "the project's own build and test commands";
}
