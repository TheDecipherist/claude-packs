<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# realtime-guard

`realtime-guard`, a hook of the `audio-core` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/audio-core/hooks/realtime-guard.mts)

PreToolUse hook (Write|Edit|MultiEdit|NotebookEdit|Bash, every route: lib/writes.mjs): blocks writes that ADD realtime-unsafe code to audio-thread functions in C++ files. Exit 2 = block, stderr goes back to Claude. `--selftest` proves it.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
