<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# user-asks

`user-asks`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/user-asks.mts)

user-asks: everything the user asked, back in front of the session, so nothing discussed is forgotten (2026-10-11: "Sometimes you 'forget' certain things we had discussed ... maybe you also need to check memory at this time?").

Every message the user sends is in the session's transcript: a turn of their own (type `user`, their text) or a message sent while the session was working (a `queue-operation` enqueue). This reads them back, with their times, two ways: - a SessionStart hook on `compact`: their asks of the last HOURS hours go back into the context, word for word; - idle-wake.mjs: the wake after their silence carries the same list. THE LEDGER: each ask has a status and its evidence, beside the project's own memory folder (~/.claude/projects/<the project's path, every character not a letter or digit made a dash>/asks-ledger.json), outside git, so compaction cannot touch it. Only OPEN asks come back word for word; done or answered ones are a count; needs-user and planned ones are one line each. Marking takes evidence (a commit, a bug number, a build.md step, or where it is planned): node user-asks.mjs --transcript <path> [--hours 24] [--all] node user-asks.mjs --mark <id> done|answered|planned|needs-user|not-an-ask "<evidence>" node user-asks.mjs --selftest On the hook contract (typescript order W4): the hook reads and says, a judge. What it reads from the process (the ledger's place, the hours) comes from the event's environment; `--mark` is the one command that writes the ledger.

## When it runs

- SessionStart, on `compact`
