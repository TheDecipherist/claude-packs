## Added

- reverse-engineering: recordings live in one folder outside the repo (layout.json "recordings"): the rule, the recordings-guard hook, doctor red for a record variable pointing into a worktree, and no clean-up (build-sweep, the delete guard, clean, prune-builds, clear-scratch) touches that folder (KWB-641)

## Fixed

- synth-creator, time-guard: generated caches (__pycache__, *.pyc, .pytest_cache, node_modules) are no unsaved work (KWB-643)
