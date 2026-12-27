<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# agent-ledger

`agent-ledger`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/agent-ledger.mts)

Logs every agent's model, brief, run time and tokens in `.claude/logs/agents.jsonl`; refuses nothing

PreToolUse + PostToolUse (Agent|Task) and SubagentStop: every agent's model, brief, run time and tokens, in `.claude/logs/agents.jsonl` (U74, gs-sm#19). It refuses nothing. One line per spawn (PreToolUse: model, subagent type, description, the first line of the prompt, masked by secret-patterns), one per finish (SubagentStop: agent id, type), and one `usage` line when a foreground agent returns (PostToolUse: resolved model, run time and tokens as Claude Code's tool_response carries them; a background launch has none). Logs are never cleared: `appendRotated` moves a full one to `.claude/logs/`. `--selftest` proves it.

## When it runs

- PreToolUse, on `Agent|Task`
- PostToolUse, on `Agent|Task`
- SubagentStop
