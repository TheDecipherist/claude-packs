// The refusals met most often, as the CLAUDE.md block tells them before the first write (KWB-604): each with its rule and a form
// that passes. `count` is how often it refused, the refusals judged wrong left out, over the author's projects up to 2026-12-30
// (node scripts/first-time-counts.mts <project dir>...). A row shows only where its hook or check is installed.
export interface FirstTime { file: string; name: string; count: number; rule: string; example: string }

const hook = (name: string, count: number, rule: string, example: string, file = name): FirstTime => ({ file: `hooks/${file}.mjs`, name, count, rule, example });
const check = (name: string, count: number, rule: string, example: string): FirstTime => ({ file: `checks/${name}.json`, name, count, rule, example });

export const FIRST_TIME: readonly FirstTime[] = [
  hook('code-shape', 3564, 'Keep every line of code within 120 columns; break it where it reads.', 'one argument or condition per line'),
  hook('template-law', 2423, 'Do not write statements the repo already has under other names: call the existing function, or make it take what differs.', '`load(path, parse)` called twice, not two loaders'),
  hook('shape-law', 1311, 'A concept `design/shape.json` declares as many is named by one instance only as an example, a selector or a constant.', '`each slot (e.g. slot 2)`, not `slot 2`'),
  hook('git-guard', 1229, 'Stage by name, and push every commit before the next one.', '`git add src/a.ts && git commit -m "..." -- src/a.ts`'),
  hook('once-only', 1178, 'Before writing a helper, find the one that exists and call it; a copy with one line changed is still a copy.', '`import { readText } from \'./files.mts\'`'),
  hook('build-guard', 830, 'Builds and test binaries run through the build queue, never straight from the shell.', '`node .claude/tools/buildq.mjs ctest --test-dir build -R name`'),
  hook('stay-inside', 683, 'Write only inside the project; scratch files go in its ignored scratch folder.', '`out/scratch/probe.py`, not `/tmp/probe.py`'),
  hook('no-find', 647, 'Never search the disk with `find`: name the path, or list what git tracks.', '`git ls-files "src/**/*.cpp"`'),
  hook('no-polling', 546, 'Never wait in a sleep loop: run the long command in the background and read its file when told it ended.', 'run_in_background, output to `out/test.txt`'),
  hook('protect-vendor', 476, 'Vendored and generated files are read-only: change the source that makes them, or wrap the library.', 'edit the generator, then run it'),
  hook('file-size-guard', 429, 'A source file stays within 300 lines: split before adding to one past about 250.', 'the new functions in their own file'),
  hook('brief-guard', 428, 'In a brief too, one instance of a "many" concept is only an example.', '`seen in: slot 2`'),
  check('py-open-with-with', 235, 'Open every file in a `with`.', '`with open(p) as f: data = f.read()`'),
  hook('unread-writes', 156, 'Write source and config with the Write or Edit tool, not through an inline program.', 'Edit `.claude/layout.json`, not `python3 -c`', 'run-hooks'),
  check('sh-strict-mode', 148, 'A shell script starts in strict mode.', '`set -euo pipefail` under the shebang'),
];

const SHOWN = 15;

/** The list's lines for what is installed (`file` is a pack path, as `hooks/code-shape.mjs`): most frequent first, then by name. */
export function firstTimeLines(installed: (file: string) => boolean, rows: readonly FirstTime[] = FIRST_TIME): string[] {
  return rows.filter((r) => installed(r.file))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, SHOWN)
    .map((r) => `- \`${r.name}\`: ${r.rule} (${r.example})`);
}
