<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# The chart of every module and route is committed before the code

`chart-first`, a rule of the `synth-creator` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/synth-creator/rules/chart-first.md)

A synth is a set of modules and the routes between them. Drawn first, the chart is the one place a route is decided: the engine and the panel are both built from it, and a review reads one picture. Drawn after, it records whatever the code happened to do.

Always do:
- Commit a Mermaid chart (`docs/**/*.mmd`, or where `layout.json` `"chart"` says) of every module and every route before any UI or engine code.
- Change the chart first when a change touches a route: the chart's commit comes before the code's.
- Before a change bigger than one control, write its blast radius from the chart: the modules and routes it touches.
- Where an as-built chart can be generated from the code, compare it with the committed design chart, and log each difference.
- Keep the chart whole: every module the code has, every route between them, and the controls that steer each route.
- In the blast radius also write what would have two sources of truth and what a cable already points into, and read the derived data (layout, params lock, enums) with a one-line query when the picture is not enough.

Never do:
- Write source before the chart is committed; `chart-first` refuses the write, naming the glob it looked for.
- Commit an empty chart, or one left out of git, to get past it: the hook reads only a committed file that is not empty.
