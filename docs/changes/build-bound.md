## Fixed

- base, the load governor: a worktree on an older kit now builds and runs tests through the main checkout's newer `buildq`, `governed` and `load`, so a queue fix reaches it without its branch taking the update: `governor-route` swaps the path in the command (KWB-694).
- synth-creator, buildq: run from a worktree on an older kit by a script, it hands the job to the main checkout's newer `buildq` (worktrees holding this release or later; KWB-694).
- base, parallel-waits and parallelize-the-wait: the advice sizes a parallel run by the load governor's share, no longer by the machine's core count (`nproc`) (KWB-695).
