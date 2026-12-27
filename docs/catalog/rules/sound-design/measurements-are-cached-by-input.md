<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A measuring tool does not repeat unchanged work

`measurements-are-cached-by-input`, a rule of the `sound-design` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/sound-design/rules/measurements-are-cached-by-input.md)

A render, measure or export tool that starts from nothing each run turns a fix round into a full run.

Always do:
- Key the cache on the input's content plus the binary's hash.
- Skip what is unchanged, and render again only what changed.
- Measure only the items a fix round changed.

Never do:
- Key a cache on a file's name or time.
- Reuse a cached result after the binary changed.
