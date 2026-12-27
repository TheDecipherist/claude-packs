<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# spec-lock

`spec-lock`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/spec-lock.mts)

Spec lock: while a build runs, the spec it builds from cannot change under it. State: .claude/spec-lock.json  { "locked": true, "globs": [...], "reason": "...", "since": "..." } node spec-lock.mjs lock "<reason>" [glob ...]   lock (Claude may do this when a build starts) node spec-lock.mjs unlock                       unlock (the USER runs this, e.g. `! node ...`) node spec-lock.mjs status node spec-lock.mjs --selftest                 proves the hook As a PreToolUse hook (Write|Edit|MultiEdit|NotebookEdit|Bash) it blocks writes to locked files by any route (lib/writes.mts: a tool, or the shell's >, >>, tee, sed -i, cp, mv, a heredoc), writes to the lock file itself, and Claude running "unlock". Words inside a heredoc body or quotes are text, never the unlock command. On the hook contract (typescript order W4): the hook is a judge and writes nothing; lock and unlock are the user's commands.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
