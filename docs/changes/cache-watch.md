## Added

- cpp: `compile-cache` watches the shared compiler cache at a session's start and on a build: at 90% of its limit, or when it has thrown entries out since the last look, Claude is told once a session to ask you whether to raise it, with the command and a size from the disk's free space. It never blocks a build (KWB-581).
- `machine install` (run by `init` and `update`) sets ccache up where it is installed: `base_dir` at the folder that holds your projects, `hash_dir = false`, and a larger `max_size` when the disk has room (a fifth of the free space, at most 100 GB). It prints each setting it changed, with the old value (KWB-581).
