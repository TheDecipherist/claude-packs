<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Every stateful element has a row in the coupling map: what a change to it reaches is read before the change, not after

`every-control-is-in-the-coupling-map`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/every-control-is-in-the-coupling-map.md)

The same fault keeps coming back: one value changes and what hangs off it is not told. A destination change makes the engine clear a switch the page still shows; a list page does not follow a patch load; a filter is lost when the patch changes. Each element was right alone. The coupling map is the one place its partners are written.

Always do:
- Give every select, lamp, screen, tab, switch, list and page selection a row in `design/couplings.json` (or layout.json `"couplings"`) before it lands: what it `resets`, `indexes` and `shows`, `on-patch-load: follows|keeps` (with `on-edit` and `on-open` where they matter), and the source (a firmware address, the code, a census run). A row with no coupling says `none: <why>`.
- Write one row for a template; it holds for every instance (`design/shape.json`).
- Where the machine imposes a coupling and the project overrides it, name the decision on the edge (`"override": "d-40"`).
- Before changing an element, run `node .claude/tools/coupling.mjs trace <element>` and take what it reaches into the work. Cite it in the step's making line: `couplings: checked <ids>`.
- Keep the check in the project's suite (the test `coupling.map`, registered with `coupling.mjs gen`), and draw the charts again after each change to the map (`coupling.mjs charts`).
- Move each element through its real input in the project's census gate and review every candidate it brings (the `trace-couplings` skill).

Never do:
- Change one element and leave a partner unread.
- Edit a drawn chart, or write a coupling into a chart and not the map.
- Drop a candidate without a reason in `"rejected"`.
