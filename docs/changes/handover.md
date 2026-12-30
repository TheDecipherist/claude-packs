## Fixed

- base: `test-verdict` with no `commands.test` asks the last configured build folder under build/ or out/ (or `--test-dir`), and says when there is none instead of running an empty one (KWB-621).
