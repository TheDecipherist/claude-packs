<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# recordings-guard

`recordings-guard`, a hook of the `reverse-engineering` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/reverse-engineering/hooks/recordings-guard.mts)

Refuses a capture or emulator run written into a scratch or build folder, and a brief or record pointing into one inside a worktree; recordings live in one folder outside the repo

recordings-guard (PreToolUse; KWB-641): where the layout names a recordings folder, no capture, oracle run or emulator run is written into a scratch or build folder, and no brief or record points a gate at one inside a worktree: a clean-up takes those. Without "recordings" it judges nothing (the rule says to name one). A judge on the hook contract: it writes no file. node recordings-guard.mjs --selftest

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash|Agent|Task`
