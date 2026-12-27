<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# dispatch-once

`dispatch-once`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/dispatch-once.mts)

Refuses a `switch` on a kind already switched on in another file. In Rust, a second lookup table on an enum, outside the enum

PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): a kind is dispatched in ONE place (v7 additions, 0.11.0). When a write ADDS a `switch` on some kind (mode, type, action, format…) and another code file of the same checkout already switches on that kind, the kind's behaviour is being spread out: the next new kind then needs an edit in every one of those places. Refused: the kind's behaviour belongs in one object, table or class (rule: behaviour-lives-with-its-kind). Every write route (lib/writes.mts judgeVerdict); a file is judged against its own checkout (a worktree against the worktree); tests, `protected` globs, vendored and built folders are never scanned. A judge on the hook contract (W4). `--selftest` proves it.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
