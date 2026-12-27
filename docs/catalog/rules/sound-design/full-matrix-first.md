<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# The engine carries the machine's whole modulation matrix the day its offsets land

`full-matrix-first`, a rule of the `sound-design` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/sound-design/rules/full-matrix-first.md)

A matrix of N destinations by M sources folded into one depth cannot be unfolded later without rewriting every patch that used it.

Always do:
- Give every destination and source pair the machine has its own depth in the engine. The panel may expose part of the matrix.
- Ask, for every modulation source, whether it runs per voice or per bank, and write the answer where the source is defined.

Never do:
- Collapse N destinations by M sources into one depth.
