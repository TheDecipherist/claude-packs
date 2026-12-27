<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# code-shape

`code-shape`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/code-shape.mts)

Refuses wide lines, packed lines, long functions, long parameter lists

PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): code stays small in every direction, not only in lines per file. Measured on a real repo: 21% of code lines held two or more statements, so a file "under 300 lines" was 500, and one function held 140 statements in 70 lines. A write is refused when it adds a line too wide or packed, a function too long, or a function with too many parameters. What already stands is judged only if it gets worse. `layout.json` "guards": { "codeShape": { "maxLineChars", "maxStatementsPerLine", "maxFunctionStatements", "maxParameters" } } changes a limit. A judge on the hook contract (typescript order W4). `--selftest` proves it.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
