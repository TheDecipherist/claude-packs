## Added

- instrument-shell: the rule `editor-reopens-where-it-was` and its gate `view-state-gate.h`, with the plant `view-state-not-restored` (KWB-623).

## Fixed

- base: `test-verdict` with no `commands.test` asks the last configured build folder under build/ or out/ (or `--test-dir`), and says when there is none instead of running an empty one (KWB-621).
