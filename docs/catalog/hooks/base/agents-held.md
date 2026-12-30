<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# agents-held

`agents-held`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/agents-held.mts)

Refuses the end of a turn while agents started in the background are still running: with nobody there (`claude -p`, a work order's runner) always, since the session's end would stop them mid-work; with someone there until a job that wakes the session within half an hour is scheduled, since they may have left

Stop, with agents started in the background still running, two ways a turn must not simply end. Nobody there (`claude -p`, a work order): the session ends when its lead ends its turn, and every background agent is stopped with it (KWB-124: four agents stopped mid-work, two with work uncommitted). A background start passes; the end of the turn is refused while one has not returned (the transcript says which, lib/background-agents.mts), also when the Stop hook is already active: a turn never ends on a pending agent (KWB-199). Someone there: the agents live on, but a lead that ends its turn does nothing until spoken to, and a user who has gone to bed says nothing for hours (KWB-601: seven hours unmerged, one agent stalled for 2.5). The turn ends only once a job that wakes the session within half an hour is scheduled (lib/wake.mts). Unattended means CLAUDE_PACKS_UNATTENDED=1 (a work order's run.sh sets it), or the nearest claude among the session's parent processes is a `claude -p` / `claude --print`. CLAUDE_PACKS_UNATTENDED=0 says someone is there, and the parents are not read. A judge on the hook contract (typescript order W4): the environment and the session's process come from the event's context (`ctx.env`, `ctx.sessionPid`), never from this process, so a resident runner reads its caller's, not its own.

## When it runs

- Stop
