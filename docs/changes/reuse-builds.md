## Added

- base: `kit.mjs worktree add` switches an idle worktree that already holds a built build folder to the new branch, so its build is incremental; `--fresh` makes a new one, and a new one says why none was reusable (KWB-585).
- base: inside-the-project names an idle built worktree when `git worktree add` or an agent brief asks for a new one (KWB-585).
- base: a base worktree per compiled project, on the trunk, made by `init` and `update` and named in layout.json `guards.git.baseWorktree`; `kit.mjs worktree base` brings it up to date and builds it (KWB-586).
- base: inside-the-project refuses a command that would delete or empty the base worktree or a kept build folder, says what it costs, and allows it when the user asks for it (KWB-586).
- cpp: `cmake-shared.mjs configure` takes each pinned fetched framework from one folder for the whole machine; `measure` says how many compiles the cache served and how many ran (KWB-585).
- cpp: compile-cache says when a configure would fetch a checkout's own copy of a framework (KWB-585).

## Changed

- base: `worktree prune-builds` keeps the reuse pool (the base and the `guards.disk.keepBuilt` newest built worktrees), clears oldest first, and clears nothing while the compiler cache is nearly full unless `--force` (KWB-586).
- base, cpp: the worktree and compiler cache rules, the load and build-preflight skills: reuse a built build folder; it is not pure cache (KWB-585, KWB-586).
