<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# agents-held

`agents-held`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/agents-held.mts)

Refuses the end of a turn in a session with nobody there (`claude -p`, a work order's runner) while an agent it started in the background has not returned: the session's end would stop it mid-work

Stop: a session with nobody there ends when its lead ends its turn, and every agent it started in the background is stopped with it (KWB-124: a rebuild run's session launched four agents with run_in_background, ended its turn 15 minutes later, and all four were stopped mid-work, two with work uncommitted). A background agent lives as long as the turn is open, and its completion reaches the lead at its next tool-call boundary (KWB-199, build/evidence/KWB-199/summary.md), so a background start passes and the end of the turn is what is refused while an agent this session started in the background has not returned. The session's transcript says which (lib/background-agents.mts). The refusal repeats while any is pending, also when the Stop hook is already active: a turn never ends on a pending agent. Unattended means CLAUDE_PACKS_UNATTENDED=1 (a work order's run.sh sets it), or the nearest claude among the session's parent processes is a `claude -p` / `claude --print`. CLAUDE_PACKS_UNATTENDED=0 says someone is there, and the parents are not read. A judge on the hook contract (typescript order W4): the environment and the session's process come from the event's context (`ctx.env`, `ctx.sessionPid`), never from this process, so a resident runner reads its caller's, not its own.

## When it runs

- Stop
