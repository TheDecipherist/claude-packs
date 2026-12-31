// parallel-waits (PreToolUse, Write|Edit|MultiEdit|NotebookEdit|Bash): work that does not depend on what it waits for runs at
// once (the rule independent-work-runs-at-once, KWB-689). One law for every language, read by one reader per language
// (lib/waits-readers.mts) on one shape (lib/waits.mts):
//   - a write, by every route (lib/writes.mts), that ADDS a candidate wait to a JavaScript, TypeScript, Python, Go or shell
//     file: an await or blocking call in a loop over items, two independent ones in a row, a Go test with no t.Parallel();
//   - a Bash command that runs a loop of real work one item after another, or a test or build command told to run one at a
//     time (pytest on two or more files with no -n, ctest or cmake --build with no -j, go test -p 1, node --test with a
//     concurrency of 1).
// A wait that must stay in turn (order matters, state is shared, a rate limit applies, a timing is measured) passes with a
// comment `in turn: <why>` on its line or the line above, in that language's comment; a command, anywhere in it. Existing
// waits are never refused: the scan lists them (`node .claude/tools/waits-scan.mjs`). A language whose parser this machine
// lacks (no python3, no go) is not judged. Another project's files are not judged.
// A judge on the hook contract (W4): it reads nothing of the process and writes nothing in the project.
//   node parallel-waits.mjs --selftest
import { isMain, runAsHook } from './lib/hook-log.mts';
import { parallelWaitsSelftest } from './lib/parallel-waits-selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Env, Hook } from './lib/types.d.mts';
import { writeAdds } from './lib/waits-readers.mts';
import { commandWaits } from './lib/waits-shell.mts';
import type { Wait } from './lib/waits.mts';
import { commandMarked, waitLines } from './lib/waits.mts';
import { judgeVerdict } from './lib/writes.mts';

const HOW = 'Run it at once (the rule independent-work-runs-at-once; the skill parallelize-the-wait shows how and how to prove ' +
  'the result the same). Where it must stay in turn (order matters, state is shared, a rate limit applies, a timing is ' +
  'measured), say why on the line or the line above, in the language\'s comment: `// in turn: <why>` or `# in turn: <why>`.\n';

const refusal = (what: string, text: string, waits: readonly Wait[]): string =>
  `BLOCKED by parallel-waits: ${what} waits for work one piece after another where nothing makes it wait.\n` +
  `${waitLines(text, waits).join('\n')}\n${HOW}`;

/** The refusal for a write that adds an open wait, or null. */
export function writeVerdict(rel: string, before: string | null, after: string | null, env: Env): string | null {
  const added = writeAdds(rel, before, after, env);
  return added.length === 0 || after === null ? null : refusal(rel, after, added);
}

/** The refusal for a Bash command that runs its work in turn, or null. */
export function commandVerdict(command: string): string | null {
  if (commandMarked(command)) return null;
  const waits = commandWaits(command);
  return waits.length === 0 ? null : refusal('this command', command, waits);
}

export const hook: Hook = (event, ctx) => judgeVerdict(event, {
  name: 'parallel-waits',
  command: (cmd) => commandVerdict(cmd),
  write: (w, rel) => writeVerdict(rel, w.before, w.after, ctx.env),
}, ctx);

const LOOP = 'for (const f of files) {\n  const t = await read(f);\n  out.push(t);\n}\n';

/** A wait is judged by the worktree's own file, as in the main checkout. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'an await in a loop, in the worktree', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/tools/read.mjs', content: LOOP } }, want: 2 },
    { label: 'the same loop marked in turn', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/tools/read.mjs', content: `// in turn: each read sees the last write\n${LOOP}` } }, want: 0 },
  ],
};

export const selftest = (): number => parallelWaitsSelftest(import.meta.url);

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'parallel-waits', hook, selftest);
