<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# param-id-lock

`param-id-lock`, a hook of the `audio-core` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/audio-core/hooks/param-id-lock.mts)

Locks parameter IDs: once a release holds an ID, it may never disappear from the source. The lock starts at the first release, never at the first sighting: before it an id may be renamed or dropped freely (DECIDED "E57 replaced"). node param-id-lock.mjs --init   the release step for ids: write .claude/param-ids.lock.json (a later release adds the new ids) node param-id-lock.mjs --status exit 1, saying why, when a lock exists, holds no ids and the unit has parameters (doctor runs it) (as PostToolUse hook)           fail (exit 2) if a locked ID is gone; with no lock, nothing is judged. Every route that writes is judged (Write, Edit, MultiEdit, NotebookEdit, and the shell's >, >>, tee, sed -i, cp, mv, rm, a heredoc; lib/writes.mjs): an id deleted by `sed -i` is gone too. node param-id-lock.mjs --selftest  proves it Where IDs are read: lib/param-sources.mjs (shared with release-lock). A file is judged in its own checkout: an agent worktree is scanned, and keeps its lock, on its own. The ids are one row of the release lock; release-lock judges the rest.

## When it runs

- PostToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
