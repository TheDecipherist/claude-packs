<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Point at documents by anchor, never by line number

`references-use-anchors`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/references-use-anchors.md)

One added line in a spec moved 189 references in its seed.

Always do:
- Cite a rule or decision in a document by a fixed anchor (`{#strike-law}`, `{#d-61}`), and code by symbol name.
- Give every rule and decision that anything cites its own anchor, and keep it through every edition.
- Gate it: every reference resolves to an existing anchor, and a new edition that drops a cited anchor is refused.
- Run `anchors-check` (`.claude/tools/anchors-check.mjs <doc>... [--project <name>=<dir>]`): a duplicated anchor fails in the document that owns it, and a reference into another project resolves when that project is on the machine; an absent project is a warning, not a failure.

Never do:
- Write `spec.md:412` or "line 412" into data, checks, docs or build.md.
- Rename or drop an anchor something still cites.
