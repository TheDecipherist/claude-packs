<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# brief-guard-count

`brief-guard-count`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/brief-guard-count.mts)

Logs each brief the brief guard refused

brief-guard-count (PreToolUse, Agent|Task and Write|Edit|MultiEdit|NotebookEdit|Bash, beside brief-guard): counts what brief-guard refuses, one line per refused concept in .claude/usage.log (time, hook "brief-guard", concept), which `claude-packs shape` reads. brief-guard used to write that line as it refused; a judge writes nothing, so the count is this recorder's (W4). It reads the event as brief-guard does (lib/brief-findings.mts) and refuses nothing.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
- PreToolUse, on `Agent|Task`
