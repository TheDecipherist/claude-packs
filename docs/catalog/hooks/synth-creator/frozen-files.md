<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# frozen-files

`frozen-files`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/frozen-files.mts)

PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): files on the frozen list cannot change, by any route (a tool, or the shell writing, copying, moving or deleting them; lib/writes.mts). While a fix is in progress, the test that proves it, the golden renders and the sound fingerprints are frozen, so the fix can't be "made to pass" by moving the target. The list lives in .claude/state/frozen.json and is set by `node .claude/tools/freeze.mjs`. `--selftest` proves it. On the hook contract (typescript order W4): a judge; the state is read, never written.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
