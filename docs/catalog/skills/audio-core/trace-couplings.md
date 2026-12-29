<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# trace-couplings

`trace-couplings`, a skill of the `audio-core` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/audio-core/skills/trace-couplings/SKILL.md)

> Use when a select, lamp, screen, tab, switch, list or page is added or changed, when a display shows stale state, or when a project has no coupling map yet.

The map is `design/couplings.json` (or layout.json `"couplings"`); its form is at the top of `.claude/hooks/lib/couplings.mts`.

Always do:
- Trace an element before changing it, and cite every id the trace reaches.
- Review every candidate against its source before it goes on a row or into `"rejected"`.

Never do:
- Edit a drawn chart: change the map and draw again.
- Count a map as built while the census has not moved its elements.

## The first map
1. Start it: `{ "version": 1, "census": "design/couplings-census.json", "couplings": [] }`.
2. Static pass: `node .claude/tools/coupling.mjs scan`. It lists each element with no row and adds the couplings the code shows as `candidates`. Write a row for each element (one per template), then scan again.
   A project whose elements it does not recognize lists its own in `"detect": [{ "kind": "select", "pattern": "makeSelect\\(\"(\\w+)\"" }]`; the list replaces the built-in one.
3. Census gate, the project's own test: read the whole resolved state of the editor (every element's value, list, lit lamp and text, by row id), move one element through its real input on a loaded factory patch, read again, and do it for each element; load another patch as a move too. Write
   `{ "moves": [{ "element": "dest", "changed": ["scene", "display"] }], "unmoved": { "<id>": "why" } }`
   to the map's `"census"` file. Plant: one coupling unhooked, seen red.
4. `node .claude/tools/coupling.mjs merge <that file>`: what the census saw and the map lacks becomes a candidate.
5. Review every candidate against the source. Put a real one on its row with its kind, or in `"rejected": [{ "from", "to", "why" }]`.
6. `node .claude/tools/coupling.mjs charts`: one chart per area, `docs/couplings/<area>.mmd`. Commit map, census and charts.
7. Put the check in the suite, so it runs with every other test. CMake, in `CMakeLists.txt`:
   ```
   execute_process(COMMAND node ${CMAKE_SOURCE_DIR}/.claude/tools/coupling.mjs gen --dir ${CMAKE_SOURCE_DIR} --cmake ${CMAKE_BINARY_DIR}/coupling.cmake COMMAND_ERROR_IS_FATAL ANY)
   include(${CMAKE_BINARY_DIR}/coupling.cmake)
   ```
   Mark the census test `FIXTURES_SETUP coupling_census`, so it runs first. The test's command names each element's files, so `ctest-reach` picks it when one changes. Another build runs `node .claude/tools/coupling.mjs check` from its test script (`gen --list` prints the command).
8. An existing project switches the hook on: layout.json `"enable": ["hooks/coupling-gate.mjs"]`, then `kit.mjs update`.

## Before a change
1. `node .claude/tools/coupling.mjs trace <element>`: the list and chart of everything downstream.
2. For each one reached, decide: the change covers it, or it is unaffected and why. Check its `on-patch-load`.
3. Write in the making line: `couplings: checked <ids>`, every id of the trace.
4. A new or changed coupling goes into the map first, then the charts, then the code.
