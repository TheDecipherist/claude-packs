// The wrapper a refusal tells the user to run a heavy command through: only one the project has. buildq.mjs comes from one pack
// and governed.mjs from base, so a hook's advice never names a path without looking (KWB-390).
//   wrapperAdvice(projectDir, command, from) -> the advice's text: the command as the project's own wrapper runs it from `from`;
//   a folder without the wrapper (a linked library) is given the project's by its full path (KWB-593)
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readLayout } from './layout.mts';

const TESTS: ReadonlySet<string> = new Set(['ctest', 'test', 'bench']);

/** Whether a heavy command runs tests (`ctest`, `go test`, `cargo test`) rather than builds. */
export const runsTests = (command: string): boolean => command.split(/\s+/).slice(0, 2).some((w) => TESTS.has(w));

/** How to run `command` through a wrapper the project has: buildq.mjs, else governed.mjs, else the layout's own build and
 *  test commands (named when it has them), else null: the project has no wrapper to name. */
export function wrapperAdvice(projectDir: string, command: string, from: string = projectDir): string {
  const tools = join(projectDir, '.claude', 'tools');
  const named = (file: string): string => {
    if (existsSync(join(from, '.claude', 'tools', file))) return `.claude/tools/${file}`;
    const full = join(tools, file);
    return /\s/.test(full) ? `'${full}'` : full;
  };
  if (existsSync(join(tools, 'buildq.mjs'))) return `node ${named('buildq.mjs')} ${command}`;
  if (existsSync(join(tools, 'governed.mjs'))) return `node ${named('governed.mjs')} --for ${runsTests(command) ? 'test' : 'build'} -- ${command}`;
  const own = readLayout(projectDir).commands ?? {};
  const listed = ['build', 'test'].filter((k) => own[k]).map((k) => `${k}: \`${own[k]}\``);
  return listed.length ? `the project's own command (.claude/layout.json commands, ${listed.join('; ')})` : "the project's own build and test commands";
}
