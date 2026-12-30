<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# build-sweep

`build-sweep`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/build-sweep.mts)

build-sweep (SessionStart, SubagentStop): an agent worktree's build trees are removed once the worktree has gone quiet, and only where the project has said yes; until then it says what it would take.

The user, 2026-11-01: "we should make [something] in claude-packs that automatically removes old build artifacts that are no longer needed". Every agent works in its own worktree under .claude/worktrees and builds the whole project there (3 to 15 GB); nothing removed them after the agent's work was merged, and two projects filled a 2 TB disk (283 GB in 88 worktrees and 642 GB in 178), until every command failed with ENOSPC.

What goes (KWB-640, after a sweep took whole out/ folders, recorded captures with them): only a BUILD TREE (lib/sweep-trees.mts: a folder with CMakeCache.txt, build.ninja or the like) inside the build output (layout.json "buildOutput", default build/**) of a worktree under .claude/worktrees that has been quiet for QUIET_MIN: no source file at depth 3 or less changed, and nothing written at the top of its build folder. Never scratch, evidence or a tracked file, never the main checkout's build, never the base worktree or the reuse pool `kit.mjs worktree add` builds in (KWB-586), never the worktree with the newest build, never one named in layout.json "keepWorktrees". It removes only where layout.json says "guards": { "disk": { "sweep": true } }: switched on by an update, it changes nothing and says what it would take. Each removal is a line of .claude/logs/build-sweep.jsonl. node build-sweep.mjs                 the hook (reads the event on stdin; sweeps in the background) node build-sweep.mjs --now [--dry-run]   sweep this project now and say what went (a dry run until the project says yes) node build-sweep.mjs --selftest On the hook contract (typescript order W4): a recorder (it deletes build folders, in a child of its own, and refuses nothing).

## When it runs

- SessionStart
- SubagentStop
