<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# run-keeps-going

`run-keeps-going`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/run-keeps-going.mts)

Opt-in. Refuses the end of a turn in a session with nobody there while its work order (`CLAUDE_PACKS_ORDER`) has no DONE; a turn already sent back that recorded nothing new in progress.md ends

run-keeps-going: a session with nobody there ends its turn only when its work order is DONE, or when a stretch since the last send-back moved nothing (unattended-runs: "never end a run with work left that you could have done"). The rule alone was not followed: supernova2's sessions 3 to 28 each did one item in 10 to 25 turns and ended, saying the order was "nowhere near finished" (KWB-next), so every item paid a cold start. A Stop hook. Nobody there is lib/unattended.mts (CLAUDE_PACKS_UNATTENDED, or a `claude -p` session). The order is CLAUDE_PACKS_ORDER (run.sh sets it), else the one folder under docs/workorders with a progress.md and no DONE; with none, or more than one and none named, it passes. Progress is the order's progress.md: the hook keeps its hash at each send-back in .claude/state/run-keeps-going.json and counts the send-backs in a row that recorded nothing; the third such ends the turn, so a run that cannot move never loops. One send-back was not enough: each session met it with a wrap-up (a refusal marked, a commit) that recorded nothing, and its next Stop passed (KWB-next, supernova2 tonight: 6 sessions in 15 minutes, each sent back once). node run-keeps-going.mjs --selftest

## When it runs

- Stop
