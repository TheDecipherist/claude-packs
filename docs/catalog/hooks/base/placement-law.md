<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# placement-law

`placement-law`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/placement-law.mts)

Refuses a kind of thing in the wrong folder

PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash; every route, lib/writes.mts): every kind of thing goes in its one place, so the rules for it load. layout.kinds says what goes where; a kind may name file patterns ("**/*.wgsl") and a content pattern (processBlock, wgpu calls, paint(Graphics)). A file of that kind, or an edit that ADDS that content, outside the kind's concept folders is refused. Content is read in C, C++ and shader files, or in the kind's own "extensions" (a TypeScript kind: [".ts", ".tsx"]; KWB-36). `--selftest` proves it. A judge on the hook contract (typescript order W4): hook(event, ctx) returns its Verdict and writes nothing.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
