<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# brief-guard

`brief-guard`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/brief-guard.mts)

Refuses a brief that names a fixed instance

PreToolUse (Agent|Task, and Write|Edit|MultiEdit|NotebookEdit|Bash): a brief, a spec or a recipe names an instance of a concept only as the example. KWB-1: one spec sentence ("PIANO in slot 1 and PAD in slot 2") and the recipes' "Slot 1 / Slot 2" headings went into nine agent briefs, and every brief got work built and proved on slot 2 alone. Judged: an agent's prompt, and what a write ADDS to docs/** or inbox/** (by every write route, lib/writes.mjs). An instance of a concept in design/shape.json (lib/shape.mjs: a number, an ordinal, a role name before a concept word, a pattern, an array index) is allowed only on a "seen in:" or "example:" line, or as a declared constant read by name (the number rule's third form; KWB-4); a selector does not excuse it here (a brief says "initSlot", not "slot 1"). The refusal quotes the manifest row and the fix: name the shape and the generator; the instance is the example. `--selftest`. A judge on the hook contract (W4): it writes nothing. The count of each refused concept in .claude/usage.log, which this hook once wrote as it refused, is the recorder brief-guard-count's (both read an event through lib/brief-findings.mts).

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
- PreToolUse, on `Agent|Task`
