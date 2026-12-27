<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Other makers' presets are read for aggregates only

`reference-presets-are-statistics-only`, a rule of the `sound-design` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/sound-design/rules/reference-presets-are-statistics-only.md)

A row, a name or a body of another maker's preset in the repo is a copy, and a shipped one is a published copy.

Always do:
- Read other makers' presets in a store outside the repo and commit only the aggregates: counts, percentiles, ranges.
- Keep a generated patch's source donors as ids in the store, never as bodies.
- State n, scope and units beside every aggregate, and give no summary of a scope under 5 patches.

Never do:
- Commit or ship another maker's preset row, name or body, as data, a fixture or a test sample.
