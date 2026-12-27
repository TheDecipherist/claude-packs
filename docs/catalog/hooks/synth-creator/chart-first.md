<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# chart-first

`chart-first`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/chart-first.mts)

chart-first: the Mermaid chart of every module and route is committed before any UI or engine code. PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): a write under a source folder of the layout (any route, lib/writes.mts) is refused while the file's own checkout has no committed chart: a file matching layout.json "chart" (a glob or a list; default docs/**/*.mmd) that is in HEAD and not empty. The chart itself, docs, tools, tests and .claude are never judged. --selftest: proves it. On the hook contract (typescript order W4): a judge; git is asked in the caller's environment and nothing is written.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
