<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# template-law

`template-law`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/template-law.mts)

Refuses a copy, a near copy or a function made again

PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): anything "component" used more than once is a template (0.23.0: html, c++ and apps; a change, an update or a test is then made once, never per copy). A write that adds an element built by hand, in the shape of one that already exists in this file or another of this checkout, is refused (lib/elements.mjs: names and text stripped). A line marked `one-off:` with its reason is left alone, and so are tests, `protected` globs, generated and built code. The other files' shapes are kept between calls, keyed by time and size, so a write reads only what changed. `--selftest` proves it. A judge on the hook contract (W4): the project and the folder come from `ctx`; it writes nothing into the project (the index it keeps is in the system's temp folder, keyed by the root).

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
