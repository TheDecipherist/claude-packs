<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# toolchain-ready

`toolchain-ready`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/toolchain-ready.mts)

Refuses every write and command, but the install itself (`machine install`), while this machine lacks Go or a language server the project's languages need; reads still work

toolchain-ready (PreToolUse on Write, Edit, MultiEdit, NotebookEdit and Bash): refuses work while this machine lacks Go, or a language server the project's languages need, and lets through the one command that installs and proves them (KWB-487: a session on a machine without Go wrote "looks good apart from Go" and went on, and nothing stopped it). Reads are not matched, so the session can still look. What is missing is worked out once a session and checkout (.claude/state/toolchain-ready.json holds the pair that was ready) and on every call only while something is, so the first call after a finished install passes. A project that wants none of it names hooks/toolchain-ready.mjs in layout.json "disable"; CLAUDE_PACKS_MACHINE=off in the environment Claude Code starts in (the kit's tests, a build machine) turns it off as well. What is looked for: lib/machine.mts.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
