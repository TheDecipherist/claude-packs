## Added

- audio-core: a coupling map of every stateful element (select, lamp, screen, tab, switch, list, page), with rule every-control-is-in-the-coupling-map and skill trace-couplings (KWB-572).
- audio-core: hook coupling-gate refuses a new element with no row, a hand-edited chart, and a step end or landing that does not cite what a touched element reaches; an existing project switches it on in layout.json "enable" (KWB-572).
- audio-core: tool coupling.mjs checks the map as the test coupling.map, draws one Mermaid chart per area, traces one element and merges what the code and a census show (KWB-572).

## Fixed

- synth-creator: app-proof no longer reads the step tool's words inside a quoted string or a heredoc as ending a step (KWB-573).
