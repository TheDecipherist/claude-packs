<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Changing an asset format is two changes: the files and the reader

`asset-format-and-reader`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/asset-format-and-reader.md)

A reader that lacks the new format looks like a missing file, and the fault is chased in the wrong place.

Always do:
- When assets change format, change the reader in the same step as the files.
- Open one file of the new format through the reader, and show it loads, before the step is called done.

Never do:
- Convert the files and leave the reader for later.
