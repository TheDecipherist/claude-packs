<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# making-check

`making-check`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/making-check.mts)

Sends a turn back when what it wrote is not what it said

making-check: a turn ends only when what it wrote is what it said it was making (claude-packs 0.9.0 item 7; KWB-1). A Stop hook. It reads the turn from the transcript (lib/turn.mjs: every file written by Write, Edit, MultiEdit, NotebookEdit or the shell, refused calls left out) and says what is missing, never holding the turn (KWB-234), when: - the turn wrote code or docs that touch a concept of design/shape.json and build.md's In progress entry for this step has no `making:` line, or the line does not name that concept; - the making line names a concept that has no row in design/shape.json, or the turn wrote source with no manifest; - a source file the turn wrote repeats code the repo already has (once-only's detector, lib/dup.mjs, on the lines the working tree adds against HEAD); - THE OVERRIDE RULE: the turn's text says it did something other than what it was told, and cites no law. Told X and a law file (design/shape.json, docs/*-spec.md, docs/laws.md) says Y: do Y, log the brief as the bug, cite the line. No law covers it: ask; overnight, decide and write it under Decisions, and cite that entry. There is no third case where Claude's own judgement overrides an instruction. It once sent the turn back (exit 2), and 62 of 92 send-backs were wrong (KWB-224); it now reports, and its recorder keeps the findings. A judge on the hook contract (W4): it writes nothing. The send-back counter it once kept as it judged is the recorder making-check-count's; this hook only reads it (lib/send-backs.mts). What it finds is lib/making-check-turn.mts. node making-check.mjs --selftest

## When it runs

- Stop
