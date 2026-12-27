<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# agent-model

`agent-model`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/agent-model.mts)

Opt-in. Refuses an agent spawn that names no model, and Opus with no listed `OPUS BECAUSE:` reason; a fork and an agent type with its own model pass

PreToolUse (Agent|Task): an agent names its model, and Opus names its reason (U73, gs-sm#18). An omitted model inherits the session's most expensive one, so an agent spawn that names none is refused, and so is one that names Opus without a line `OPUS BECAUSE: <reason>` in its prompt, the reason one the project lists (`layout.json` guards.agentModel.opusReasons). Exempt: a fork (its model is ignored), and an agent type whose own definition (.claude/agents/<type>.md, in the checkout or the user's folder) sets `model:` in its frontmatter. Opt-in (a new refusal never switches on in an existing project: "enable"). A judge on the hook contract; it reads a few small files and writes none. `--selftest` proves it.

## When it runs

- PreToolUse, on `Agent|Task`
