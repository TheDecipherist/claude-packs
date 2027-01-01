// waits-shell: the shell reader of waits (lib/waits.mts), for a written script and for a Bash command, read on the kit's own
// shell blanker (languages.mts: comments and quoted text blanked at the same offsets).
//   loop:    a `for ... do ... done` or `while read ...; do ... done` whose body runs a program that does real work (an
//            interpreter, a test runner, a build, a fetch) with no `&`: one item after another. Not a candidate: a body
//            that sleeps (a poll) or leaves early (break, exit).
//   command: a test or build command told to run one at a time, or never told to run at once: pytest on two or more test
//            files with no `-n` (pytest-xdist), `ctest` with no `-j`/`--parallel`, `cmake --build` with no `-j`/`--parallel`,
//            `go test` with `-p 1` or `-parallel 1`, `node --test` with `--test-concurrency=1`.
import { bareWords } from './command-prefix.mts';
import { lineAt } from './cpp-scan.mts';
import { languageOf } from './languages.mts';
import type { Found, Wait, WaitReader } from './waits.mts';
import { withFix } from './waits.mts';

const FIXES = {
  loop: 'run the items at once, as many as the load governor grants and never every core: run the script as ' +
    '`node .claude/tools/governed.mjs --for test --want <n> -- bash <script>` and in it ' +
    '`printf "%s\\n" "${items[@]}" | xargs -P "$CLAUDE_PACKS_TEST_CORES" -I{} <cmd> {}`',
  command: 'run the work at once, on the governor\'s share and never every core: `<n>` is what ' +
    '`node .claude/tools/load.mjs ask --for test` gives (`ctest -j <n>`, `cmake --build <dir> -j <n>`, `pytest -n <n>` ' +
    'with pytest-xdist), and `$CLAUDE_PACKS_TEST_CORES` in a script run through `governed.mjs`; `go test` with its ' +
    'default -p and `node --test` with its default concurrency are cut to the share by `governed`',
  row: 'start both with `&`, then one `wait`', test: 'run the tests beside each other',
} as const;

const RUNS = /(?:^|[\s;|&(/])(?:python3?|node|pytest|ctest|cmake|make|ninja|go|cargo|npm|npx|deno|bun|ruby|curl|wget|ffmpeg|sox|docker)(?=\s|$)/m;
const JOB = /(?<![&>|])&(?![&>])/;
const SLEEPS = /(?:^|[\s;])(?:sleep|break|exit)(?=\s|;|$)/m;
const LOOP = /(?:^|[\s;|&(])(?:for\s+\w+\s+in\b|while\s+(?:IFS=\S*\s+)?read\b)/gm;

// The body of the loop the head at `at` starts: from its `do` to the `done` that closes it, as [from, to), or null.
function loopBody(code: string, at: number): [number, number] | null {
  const words = /(?<![\w-])(do|done)(?![\w-])/g;
  words.lastIndex = at;
  let depth = 0;
  let from = -1;
  for (let m = words.exec(code); m; m = words.exec(code)) {
    if (m[1] === 'do') { depth += 1; if (from < 0) from = m.index + 2; }
    else if (--depth === 0) return from < 0 ? null : [from, m.index];
  }
  return null;
}

function loops(code: string): Found[] {
  return [...code.matchAll(LOOP)].flatMap((m) => {
    const body = loopBody(code, m.index);
    const text = body ? code.slice(body[0], body[1]) : '';
    if (!body || !RUNS.test(text) || JOB.test(text) || SLEEPS.test(text)) return [];
    return [{ kind: 'loop' as const, line: lineAt(code, m.index + (/^[\s;|&(]/.test(m[0]) ? 1 : 0)) }];
  });
}

const TEST_FILE = /(?:^|\s)\S+\.py(?:::\S*)?(?=\s|$)/g;
// A test or build segment that runs its work one at a time: the test of the segment, and what says it runs at once.
const SERIAL: readonly { runs: RegExp; atOnce: RegExp; many?: boolean }[] = [
  { runs: /(?:^|[\s/])(?:pytest|py\.test)(?=\s|$)|python3?\s+-m\s+pytest(?=\s|$)/, atOnce: /\s(?:-n\s*\S|--numprocesses|-p\s+xdist)/, many: true },
  { runs: /(?:^|[\s/])cmake\s+--build(?=\s|$)/, atOnce: /\s(?:-j|--parallel)|CMAKE_BUILD_PARALLEL_LEVEL=/ },
  { runs: /(?:^|[\s/])go\s+test\s+.*-(?:p|parallel)[= ]1(?=\s|$)/, atOnce: /$^/ },
  { runs: /--test-concurrency[= ]1(?=\s|$)/, atOnce: /$^/ },
];

// A ctest is judged only where it is the command that runs, and runs tests (KWB-699): not a word after `which` or `echo`, not
// its version, its help or a listing.
const QUEUE = /(?:^|\/)(?:buildq|governed|quiet-test)\.mjs$/;
const NO_RUN = /^(?:--version|--help|-h|-N|--show-only(?:=.*)?|--print-labels)$/;
const AT_ONCE = /^(?:-j.*|--parallel.*|CTEST_PARALLEL_LEVEL=.*)$/;

function serialCtest(segment: string): boolean {
  const all = segment.trim().split(/\s+/);
  let words = bareWords(all);
  while (/(?:^|\/)node$/.test(words[0] ?? '') && QUEUE.test(words[1] ?? '')) {
    const dashes = words.indexOf('--');
    words = bareWords(words.slice(dashes < 0 ? 2 : dashes + 1));
  }
  return /(?:^|\/)ctest$/.test(words[0] ?? '') && !all.some((w) => AT_ONCE.test(w)) && !words.some((w) => NO_RUN.test(w));
}

function commands(code: string): Found[] {
  let at = 0;
  return code.split(/(&&|\|\||\$\(|[;|\n()`])/).flatMap((seg) => {
    const start = at;
    at += seg.length;
    const serial = serialCtest(seg) || SERIAL.some(({ runs, atOnce, many }) =>
      runs.test(seg) && !atOnce.test(seg) && (!many || (seg.match(TEST_FILE) ?? []).length >= 2));
    return serial ? [{ kind: 'command' as const, line: lineAt(code, start) }] : [];
  });
}

const blank = (src: string): string => languageOf('.sh')?.blank(src) ?? src;

/** The candidate waits of one shell script: its loops. */
export const shellWaits = (src: string): Wait[] => withFix(loops(blank(src)), FIXES);

/** The candidate waits of one Bash command: its loops and its serial test and build commands. */
export function commandWaits(command: string): Wait[] {
  const code = blank(command);
  return withFix([...loops(code), ...commands(code)].sort((a, b) => a.line - b.line), FIXES);
}

export const shellReader: WaitReader = { name: 'shell', exts: ['.sh', '.bash'], read: (sources) => sources.map(shellWaits) };
