## Fixed

- base: a layout.json "disable" of a hook holds at once, for the checkout the call works in, not only at the next update (KWB-630)
- base, kit-fresh: a session started in a worktree whose .claude lags the trunk is told at its start, with the merge command (KWB-631)
- base, kit.mjs worktree add: one add at a time chooses and switches an idle worktree, so two started together never get the same one (KWB-634)
