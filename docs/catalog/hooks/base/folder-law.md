<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# folder-law

`folder-law`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/folder-law.mts)

Refuses a new source file outside the layout

PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): a NEW source file may only be created inside a layout folder, by any route that creates a file: the Write tool, or the shell (>, >>, tee, cp, mv, touch, a heredoc into a file; lib/writes.mts). An Edit, MultiEdit, NotebookEdit or sed -i never creates a file, so it is never judged here. The layout lives in .claude/layout.json and is summarised in CLAUDE.md; this makes it structural. Existing files can always be edited; moving them is a separate, deliberate job. `--selftest` proves it. A judge on the hook contract (typescript order W4): hook(event, ctx) returns its Verdict; the layout is read per file, from its own checkout.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
