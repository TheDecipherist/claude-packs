<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Work that does not depend on what it waits for runs at once

`independent-work-runs-at-once`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/independent-work-runs-at-once.md)

Every wait for something the next step does not need is time spent for nothing: a judge run file after file in one process for 74 minutes, Python tests run one file at a time because pytest had no `-n`, a machine stepped one sample at a time in interpreted code, independent awaits each costing a round trip. The law is one for every language; the checks read JavaScript, TypeScript, Python, Go and shell today, and a language with no reader yet is held to it all the same (KWB-689).

Always do:
- Start independent work together and wait once:
  - JavaScript and TypeScript: `await Promise.all(items.map(...))`, `Promise.allSettled` where a partial failure is fine, a bounded pool where a rate limit applies.
  - Python: `concurrent.futures.ThreadPoolExecutor` for subprocesses and I/O, a `ProcessPoolExecutor` (or `multiprocessing`) for Python CPU work, `asyncio.gather` for awaits.
  - Go: a goroutine per item with a `sync.WaitGroup`, or an `errgroup.Group` (`SetLimit` for a bound); `t.Parallel()` in every test that shares nothing.
  - Shell: `xargs -P "$CLAUDE_PACKS_TEST_CORES"` in a script run through `node .claude/tools/governed.mjs`, or `cmd &` for at most that many and one `wait` after them.
  - Test runners and builds: `pytest -n <n>` (pytest-xdist), `node --test` at its default concurrency, `go test` at its default `-p`, `ctest -j <n>`, `cmake --build <dir> -j <n>`.
- Size the parallel run by the load governor's share, never by the machine's core count: `<n>` is what `node .claude/tools/load.mjs ask` gives, and `$CLAUDE_PACKS_TEST_CORES` inside a governed job.
- Make a per-item loop of interpreted code (per sample, per pixel, per row) vectorised or compiled when it is what the run's time goes to: measure first, then change only that loop.
- Batch many writes or calls into one where the service has the form (a bulk write, a batch API).
- Where the work must stay in turn (order matters, state is shared, a rate limit applies, a timing is measured), say why on the line or the line above, in that language's comment: `// in turn: <why>`, `# in turn: <why>`. On a command, anywhere in it.
- Prove the parallel form gives the same result as the serial one (byte for byte where it is data) and measure both: the skill `parallelize-the-wait`.
- List what a project already holds with `node .claude/tools/waits-scan.mjs`, and fix or mark each one a change touches.

Never do:
- Await, or make a blocking call, in a loop over items that do not depend on each other.
- Write two independent waits in a row where neither reads what the other gives.
- Run a test suite or a build one job at a time on a machine with cores to spare, unless a measured timing needs it.
- Mark a wait `in turn:` with no reason, or with a reason that does not hold.

## Check
`parallel-waits` (base) refuses a write that adds an open wait, and a Bash command that runs its work in turn. One reader per language on one shape (`hooks/lib/waits.mts`, `hooks/lib/waits-readers.mts`): JavaScript and TypeScript on the kit's own lexer; Python through its own `ast` (`python3 -I`); Go through `go/ast`, a small program built once per version; shell on the kit's shell lexer. A language whose parser the machine lacks is not judged there. Existing waits are never refused: `waits-scan` lists them.
