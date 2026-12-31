## Fixed

- base, `kit.mjs worktree add`: a worktree that a live session reads its hooks from, or works in, is never switched to another branch or cleared; the heartbeat hook records it (KWB-649).
- base, `inside-the-project`: inside a kept worktree, a git-ignored scratch folder or a test's output folder may be removed; the build itself, a tracked path and the worktree are still refused (KWB-650).
