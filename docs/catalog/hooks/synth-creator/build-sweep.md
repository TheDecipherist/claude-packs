<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# build-sweep

`build-sweep`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/build-sweep.mts)

build-sweep (SessionStart, SubagentStop): an agent worktree's build output is removed once the worktree has gone quiet.

The user, 2026-11-01: "we should make [something] in claude-packs that automatically removes old build artifacts that are no longer needed". Every agent works in its own worktree under .claude/worktrees and builds the whole project there (3 to 15 GB); nothing removed them after the agent's work was merged, and two projects filled a 2 TB disk (283 GB in 88 worktrees and 642 GB in 178), until every command failed with ENOSPC.

What goes: only the build output (layout.json "buildOutput", default build/**) of a worktree under .claude/worktrees that has been quiet for QUIET_MIN: no source file at depth 3 or less changed, and nothing written at the top of its build folder (.ninja_log, CMakeCache.txt: a build in progress writes there). Never the main checkout's build, never a source file, never a worktree itself (it may hold uncommitted work), never the worktree with the newest build (the one most likely being played), never a worktree named in layout.json "keepWorktrees". A build can always be made again; that is why only the build goes. At SessionStart it also says when the disk is low, so the next agent's build does not fill it. node build-sweep.mjs                 the hook (reads the event on stdin; sweeps in the background) node build-sweep.mjs --now [--dry-run]   sweep this project now and say what went node build-sweep.mjs --selftest On the hook contract (typescript order W4): a recorder (it deletes build folders, in a child of its own, and refuses nothing).

## When it runs

- SessionStart
- SubagentStop
