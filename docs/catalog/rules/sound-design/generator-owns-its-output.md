<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A generator removes its own stale output

`generator-owns-its-output`, a rule of the `sound-design` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/sound-design/rules/generator-owns-its-output.md)

A bank that a generator no longer makes stays on disk and ships beside the new one unless the generator deletes it.

Always do:
- Delete, in a bank or file generator, every file it wrote last run that this run did not make.
- Mark each generated file, and make a gate count the files carrying the marker that no run made.

Never do:
- Leave a stale generated file for a person to find.
- Delete a file the generator did not mark.
