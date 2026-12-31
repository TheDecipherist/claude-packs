<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# heartbeat

`heartbeat`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/heartbeat.mts)

Records what each agent did last and when, for the status line; refuses nothing

heartbeat (1.8.0): every agent's sign of life, written by the hooks, never by the agent (the user: "a user will think that its crashed if it doesnt update regularly", "it should be the hooks themselves that do it"). Before and after every tool call, async so it never holds one, it writes what that agent is doing into the main checkout's .claude/logs/heartbeats/<worktree>.json (lead.json for the checkout itself): { t, event: pre|post, tool, what, agent }. The status line and `status` read it: what each agent is doing and how long ago, a long call as running, and nothing for minutes as quiet. The agent is the worktree its call works in: its cwd, else the first worktree path the call names, else the worktree its agent id last worked in. It refuses nothing, and writes only inside the project. It also writes the session's lease (lib/session-lease.mts, KWB-649): the folders a live session holds, so none is switched. A recorder on the hook contract (typescript order W4): it writes files and refuses nothing; the time is the event's (`ctx.now`).

## When it runs

- PreToolUse
- PostToolUse
