<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# schemas-only

`schemas-only`, a hook of the `zod` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/zod/hooks/schemas-only.mts)

schemas-only (PreToolUse, Write|Edit|MultiEdit|NotebookEdit|Bash): a Zod schema is written once, in the schemas folder (STEP 3 item 4: "Zod v4 schemas only under schemas/"). Routes, handlers, adapters and the web app import the shape from there (and infer its type with z.infer), so a request, a record and a form never drift apart. Refused, by every write route (lib/writes.mjs): a write that ADDS a `z.object(` (or `z.strictObject(` / `z.looseObject(`) to a JS or TS file outside the layout's "schemas" concept (default: any schemas/ folder). env.ts is the one other place a shape lives (the environment's names and types); it is let through. Another project's files are not judged. node schemas-only.mjs --selftest

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
