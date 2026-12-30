## Added

- base: `kit.mjs clean` reports what the disk holds (each worktree's build size, branch, landed, idle or pooled, scratch output, evidence, .pack-new files, the compiler cache, the largest build folder's targets) and deletes nothing; `--apply` clears the build folders of idle worktrees outside the reuse pool and old scratch no tracked file names (KWB-590).
- cpp: build output past `guards.disk.warnGb` (150 GB) is said once a session, with the largest folder and the objects its targets compile again and again (KWB-590).
- base: `init`, `add` and `update` end with the `git add` of every file the run wrote, new ones included (KWB-587).

## Fixed

- base: doctor fails when a committed hook or tool imports a file git does not track (KWB-587).
- base: `update` run in a worktree writes that worktree's layout.json and package.json, never the main checkout's (KWB-588).
- base: the resident daemon runs a hook that failed to load on a fresh worker once its files change, with no restart (KWB-589).
