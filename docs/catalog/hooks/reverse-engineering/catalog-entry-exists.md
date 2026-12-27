<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# catalog-entry-exists

`catalog-entry-exists`, a hook of the `reverse-engineering` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/reverse-engineering/hooks/catalog-entry-exists.mts)

Refuses to tick a step that names a reverse-engineered module until the module has its catalog entry

PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): a step naming a reverse-engineered module is not ticked in build.md until the module has its catalog entry. A step line `- [x] ... module: <category>/<entry>` (category one of filters, oscillators, envelopes, lfos, effects; entry the path under it, no extension, as the category's SCHEMA.md lays it out) needs `<catalog>/<category>/<entry>.md` (the evidence) and `.h` (the runnable code). The catalog is the path in layout.json "catalog"; with none named the hook passes (the `file-into-the-catalog` skill says the same). `--selftest` proves it. On the hook contract (typescript order W4): a judge; nothing is written.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
