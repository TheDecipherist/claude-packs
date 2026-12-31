<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# parallel-waits

`parallel-waits`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/parallel-waits.mts)

Refuses a write that adds work waiting in turn where nothing makes it wait (an await or blocking call in a loop over items, two independent ones in a row, a Go test with no t.Parallel()) in JavaScript, TypeScript, Python, Go or shell, and a test or build command run one job at a time, unless an `in turn: <why>` comment says why

parallel-waits (PreToolUse, Write|Edit|MultiEdit|NotebookEdit|Bash): work that does not depend on what it waits for runs at once (the rule independent-work-runs-at-once, KWB-689). One law for every language, read by one reader per language (lib/waits-readers.mts) on one shape (lib/waits.mts): - a write, by every route (lib/writes.mts), that ADDS a candidate wait to a JavaScript, TypeScript, Python, Go or shell file: an await or blocking call in a loop over items, two independent ones in a row, a Go test with no t.Parallel(); - a Bash command that runs a loop of real work one item after another, or a test or build command told to run one at a time (pytest on two or more files with no -n, ctest or cmake --build with no -j, go test -p 1, node --test with a concurrency of 1). A wait that must stay in turn (order matters, state is shared, a rate limit applies, a timing is measured) passes with a comment `in turn: <why>` on its line or the line above, in that language's comment; a command, anywhere in it. Existing waits are never refused: the scan lists them (`node .claude/tools/waits-scan.mjs`). A language whose parser this machine lacks (no python3, no go) is not judged. Another project's files are not judged. A judge on the hook contract (W4): it reads nothing of the process and writes nothing in the project. node parallel-waits.mjs --selftest

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
