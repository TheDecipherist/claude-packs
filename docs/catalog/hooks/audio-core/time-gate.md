<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# time-gate

`time-gate`, a hook of the `audio-core` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/audio-core/hooks/time-gate.mts)

Refuses a landing or a release while a rhythm destination has no passing sync probe for its code

time-gate (PreToolUse, Bash): nothing lands or is released with a rhythm destination whose sync was not measured (KWB-625). At a landing of a branch that changed product code, and at a release (a version tag, `gh release create`, `release-lock.mjs --release`): design/time.json is on the ref, and every rhythm row has a passing sync-probe report for its code as it stands, its planted dead clock seen red. `--selftest` proves it. A judge on the hook contract: it writes no file.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
