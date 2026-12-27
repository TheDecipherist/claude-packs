<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# once-only-index

`once-only-index`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/once-only-index.mts)

Adds the written code to the copy index, only for a write that went through

once-only-index (PostToolUse, Write|Edit|MultiEdit|NotebookEdit|Bash): the recorder half of once-only (typescript order W4, review-2 2.10). once-only judges a write before it lands and writes nothing; this brings the checkout's index of source files (lib/dup-index.mts) up to date after a write that happened, so the next judgement reads the files as they are. It refuses nothing. A write another hook refused never reaches here (Claude Code fires PostToolUse only for a call that ran), and a call that failed says so in its response and is left out. It writes the index in the system's temp folder, never the project. node once-only-index.mjs --selftest

## When it runs

- PostToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
