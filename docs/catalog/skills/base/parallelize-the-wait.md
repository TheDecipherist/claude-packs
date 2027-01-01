<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# parallelize-the-wait

`parallelize-the-wait`, a skill of the `base` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/base/skills/parallelize-the-wait/SKILL.md)

> Use when a run, a test suite, a build or a judge takes long, when cores sit idle while work waits, when parallel-waits refuses a write or a command, or before marking a wait `in turn:`.

The law is `independent-work-runs-at-once`. This is how to find the waits that cost the time, change them, and show nothing changed but the time.

Always do:
- Measure first, and change the wait the time goes to.
- Read each candidate as independent or dependent before changing it.
- Prove the parallel form gives the serial form's result, and write both timings down.

Never do:
- Spread work whose items read, write or need each other.
- Mark a wait `in turn:` without a reason a reader can check.

## 1. Find where the time goes, before changing anything

- The slow calls: `.claude/logs/slow-calls.jsonl` holds a row for every call seen past five minutes, with its command. Group them by kind; the biggest group is the first target.
- One run, timed: `/usr/bin/time -p <command>`. Compare `real` with `user + sys`: when `real` is close to `user` on a many-core machine, one core did the work and the rest waited.
- Inside the run: a profile of one run (`python3 -m cProfile -s cumtime`, `node --cpu-prof`, `go test -cpuprofile`, `perf`). A per-item interpreted loop (per sample, per pixel, per row) at the top of the profile is a loop to vectorise or compile, not to spread.
- In the code: `node .claude/tools/waits-scan.mjs [<path> ...]` lists every candidate wait the readers see. A candidate is a place to look, not a verdict.

## 2. Independent or dependent: read it

Independent when no item reads what another item gives, writes what another reads, or needs another to have happened first.

Dependent (keep it in turn, and say why with `in turn: <why>`):
- the next step reads the last one's result (a cursor, a page token, a chain);
- they share state that is not safe to touch at once (one file, one clone, one database row, one process-wide trap or setting);
- a rate limit or a resource that takes one user at a time;
- the timing itself is what is measured (a benchmark, a test that checks order);
- a step makes what the next one uses (an install before the check that reads it).

A write followed by a read of the same thing is dependent even when no variable links them.

## 3. Pick the form

| Language | I/O and subprocesses | CPU work |
|---|---|---|
| JavaScript, TypeScript | `Promise.all(items.map(async ...))`, a bounded pool | `worker_threads`, or child processes |
| Python | `ThreadPoolExecutor().map` | `ProcessPoolExecutor`, `multiprocessing.Pool`, numpy |
| Go | goroutines, `sync.WaitGroup`, `errgroup` with `SetLimit` | the same |
| Shell | `xargs -P "$CLAUDE_PACKS_TEST_CORES"`, `&` and one `wait` | the same |

Test runners and builds: `pytest -n <n>`, `node --test` at its default concurrency, `go test` at its default `-p` and `t.Parallel()`, `ctest -j <n>`, `cmake --build <dir> -j <n>`.

The number of workers is the load governor's share, never the machine's core count (`nproc`) and never a fixed number past the share: `<n>` is what `node .claude/tools/load.mjs ask` gives. A script that fans out runs as `node .claude/tools/governed.mjs --want <n> -- bash <script>` and reads `$CLAUDE_PACKS_TEST_CORES`, the cores it was granted.

Keep output in input order (collect by index, or `map`, which keeps order), so a report or a file is the same as before.

## 4. Prove it is the same

- Run the serial form and the parallel form on the same input; compare their outputs byte for byte (`cmp`, `sha256sum`) where the output is data, or the same tests passing where it is behaviour.
- Run the parallel form at least three times: a race shows as a result that changes between runs. Go: `-race`.
- A test that fails only beside others shares state: give it its own (temp folder, port, environment) or mark it `in turn:` with what it shares.

## 5. Measure before and after

Write down `real` for both forms, on the same machine and load, in the commit or the bug entry: "serial 25.5 s, parallel 21.0 s". A change that does not save time is reverted; a wait marked `in turn:` says why in words a reader can check.
