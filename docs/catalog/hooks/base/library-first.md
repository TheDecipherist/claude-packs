<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# library-first

`library-first`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/library-first.mts)

Refuses a chip page, a data sheet or a circuit report kept as a copy in a project, a chip filed again in the reference library under another maker's number or a package suffix (the library's own resolver answers), and a factory bank written into the library; a delete passes

library-first: a chip is filed once, in the reference library, for every machine (KWB-443, KWB-444). Two refusals: a copy in a project: a chip page, a data sheet or a circuit report written inside a project that is not the library (one project kept 96 chip pages and 25 circuit reports the library held; 3 had drifted). The project keeps change-order.md and code-check.md beside the reports, and what its layout names in `guards.libraryFirst.keep`. A delete passes: removing a copy is the fix. a chip filed again: a new `chips/<maker>/<part>/` folder in the library for a part the library already holds, by its number, an alias, or the same chip under another maker's number or a package suffix (the library's own resolver answers: tools/chip-plan.mjs). The fix is a seen-in row and an "Also printed as" number on the filed page (chip-plan --record); a part that is truly another one says so on its page: "Distinct from: <the filed part> (why)". a bank in the library: a factory bank (a .syx dump) written into the library (KWB-445). The bank stays in the eproms archive; the library keeps its record (tools/bank-record.mjs: place, size, SHA-256, every copy, the sysex structure). A library with no resolver, or one that cannot answer, is not judged.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
