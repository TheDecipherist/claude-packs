<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# coupling-gate

`coupling-gate`, a hook of the `audio-core` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/audio-core/hooks/coupling-gate.mts)

Refuses a new stateful element with no coupling-map row, a hand-edited coupling chart, and a step end or landing that does not cite what a touched element reaches

coupling-gate (PreToolUse, Write|Edit|MultiEdit|NotebookEdit|Bash): a change to one stateful element is not made blind to what hangs off it (KWB-572: a destination change cleared a switch and the page still showed it; a page did not follow a patch load). - a write to a chart the coupling map draws is refused unless it is exactly what the map draws; - a write that declares a new stateful element (select, lamp, screen, tab, switch, list, page) with no row is refused; - an edit that touches a mapped element is told that element's trace and what to cite; - a `step finish`, and a landing, are refused until build.md or a commit message cites every touched element and what it reaches: `couplings: checked <ids>`. A landing is also refused while the project's suite does not run coupling.mjs. Judges only; it writes no file. `--selftest` proves it (lib/coupling-selftest.mts).

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
