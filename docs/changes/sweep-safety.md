## Fixed

- synth-creator, build-sweep: only a build tree goes (a folder with CMakeCache.txt, build.ninja or the like), never scratch, evidence, a tracked file, the base worktree or the reuse pool; it removes nothing until layout.json says "guards": { "disk": { "sweep": true } }, saying what it would take; each removal is logged in .claude/logs/build-sweep.jsonl (KWB-640)
