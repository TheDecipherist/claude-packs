<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# speed-plan-first

`speed-plan-first`, a hook of the `audio-core` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/audio-core/hooks/speed-plan-first.mts)

Refuses the first engine source of a rebuild until the speed plan gives every output, input, port, sensor, control, display, storage and background job of the machine its fate in the plug-in (built, not built, value only, stub, on demand) and why

speed-plan-first: no engine source before the speed plan says what the machine has that a plug-in never plays (KWB-560). PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): a write to engine source (the layout's audio, engines and dsp folders, or its own `cpu.code`, read as cpu-gate reads them; any route, lib/writes.mts) is refused unless, in the file's own checkout, docs/speed-plan.md (layout.json "speedPlan": { "file" }) is a table | part | on the machine | in the plug-in | why |, every row naming its part, a fate (built, not built, value only, stub, on demand) and a why, no part twice. A plan the same call writes counts as written. --selftest: proves it. A judge: it writes no file.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
