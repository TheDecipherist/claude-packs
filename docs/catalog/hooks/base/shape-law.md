<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# shape-law

`shape-law`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/shape-law.mts)

Refuses a literal instance of a many concept

PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): the shape law at write time, by every write route (lib/writes.mts), in every folder; only design/shape.json "exclude" (generated files, vendored code) is left out. KWB-1: a hard-coded "slot 2" got past checks scoped to the engine folders. What a write may not ADD (what was there before is scan's job): - an instance literal of a concept (lib/shape.mts, the number rule): a pattern hit, a concept word with a number or an ordinal, [N] on a per-instance array, `x == N` / `case N:` on a concept-named expression, a call that drives one instance by number, a hand-listed set (one line per instance), a role name before a concept word ("the PAD slot"); allowed only as an example ("seen in:"), a listed selector, or a declared constant: "example, rule, or constant?"; - in a test (under test/, tests/, probes/, or named *test* / *_probe*): the same, read as a test that drives one instance; the test loops over every instance or takes the instance as a parameter; - a selector for a concept (pickSlot, slotFor, firstSlot, ownerSlot) not listed in the manifest; - a new type that holds instances (made N times in an indexed collection; KWB-543) whose concept has no row. No design/shape.json: nothing is declared, so nothing is judged (doctor fails a project of a configuration that needs one). `--selftest`. A judge on the hook contract (typescript order W4): it refuses and writes nothing. The count of refusals per concept that it once appended to .claude/usage.log is the runner's now: every refusal is in .claude/logs/refusals.jsonl with its reason.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
