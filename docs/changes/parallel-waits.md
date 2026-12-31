## Added
- base: the rule `independent-work-runs-at-once`. Work that does not depend on what it waits for runs at once, in every language. Where the work must stay in turn, a comment `in turn: <why>` says why, the same marker in every language [KWB-689]
- base: the hook `parallel-waits`. It refuses a write that adds an await or blocking call in a loop over items, two independent waits in a row, or a Go test with no `t.Parallel()`, in JavaScript, TypeScript, Python, Go or shell. It also refuses a Bash command that runs a loop of real work one item at a time, pytest on two or more files with no `-n`, `ctest` or `cmake --build` with no `-j`, `go test -p 1`, and `node --test` at a concurrency of 1. It uses one reader per language on one shared shape: the kit's own lexer for JS/TS, Python's `ast` through `python3 -I`, `go/ast` for Go, and the kit's shell lexer [KWB-689]
- base: the tool `waits-scan` (`node .claude/tools/waits-scan.mjs`), which lists the waits a project already holds. The hook never refuses existing code [KWB-689]
- base: the skill `parallelize-the-wait`: find the waits that cost the time, tell independent work from dependent work, pick the form for each language, prove the result is identical, and measure before and after [KWB-689]

## Changed
- The kit's own sources pass the new check. proxy/'s Go tests run with `t.Parallel()`, except the node-runner tests, which are marked [KWB-689]

## Removed
- js-ts: the rule `parallel-independent-awaits`. Its law is now the base rule, for every language [KWB-689]
