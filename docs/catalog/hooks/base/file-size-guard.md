<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# file-size-guard

`file-size-guard`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/file-size-guard.mts)

Refuses a source file past its line limit

PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): no source file grows past the line limit, by any route (a tool, or the shell's >, >>, tee, sed -i, cp, mv, a heredoc; lib/writes.mts). A PostToolUse warning comes too late (the file has already grown and the extraction is rework), so this refuses the edit before it lands. Shrinking or keeping an already-long file is allowed, so splitting a big file is never blocked. Limit: layout.maxFileLines, default 300. A judge on the hook contract (typescript order W4): the limit is read from the layout of the file's own checkout. `--selftest` proves it.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
