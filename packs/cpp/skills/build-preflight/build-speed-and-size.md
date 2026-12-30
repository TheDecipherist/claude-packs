# Build speed and size

The record of what has made builds faster and smaller, and the targets a project is held to. It grows with every new measure. Add rows in claude-packs (`packs/cpp/skills/build-preflight/`), since an `update` replaces a project's copy.

## Measures

| Date | Project | What changed | Before | After | Kit change |
|---|---|---|---|---|---|
| 2026-11-09 | matrix12 | Every build compiles through the shared compiler cache, with `base_dir` so worktrees hit the same entries | 224 s for a fresh worktree's build of 260 files | 18 s, 260 of 260 from the cache | KWB-112, `compile-cache` |
| 2026-12-29 | the machine's shared cache | The kit sets `base_dir`, `hash_dir = false` and the cache size, and watches the cache | 10.0 of 10.0 GB full, 514 cleanups | not measured | KWB-581, `machine install`, `compile-cache` |
| 2026-12-29 | vsynthgt | The build queue hands each build its share of the cores | load 15 to 20 with two builds | not measured | KWB-582, `buildq` |
| 2026-12-29 | vsynthgt | The quiet test runner looks once a second, with tools spawned by full path | 11.10 s of runner CPU in a 15 s run, 7 `lsappinfo` calls a second | 0.41 s, 1 call a second | KWB-583, `quiet-test` |
| 2026-12-29 | vsynthgt | `gnu-shell` writes its PATH lines once a session | 794 PATH entries (25 different); 165 ms of CPU to spawn a tool by name | each line written once; under 1 ms to spawn it by full path | KWB-584, `gnu-shell` |
| 2026-12-29 | vsynthgt | A new task reuses a built worktree, a base worktree stays built, pinned framework sources are shared | a full configure and about 1,200 compile steps for each new worktree | an incremental build, not measured | KWB-585, KWB-586, `worktree add`, `cmake-shared` |
| 2026-12-29 | vsynthgt | `clean` and the size watch | about 200 GB of build output every few days | not measured | KWB-590, `clean`, `compile-cache` |
| 2026-12-29 | vsynthgt | Test plants compile only their own file and link one shared OBJECT library | a 65 GB build folder; 36,924 compile steps; 13,845 compiles for one header; 66 targets compiling the editor | about 4.4 GB of objects (estimated, the whole tree was not built); 8,193 compile steps; 564 compiles; 2 targets | KWB-591, rule `cpp-a-plant-compiles-only-its-file` |

## Targets

| Measure | Target | How to measure | Watched by |
|---|---|---|---|
| Targets that compile one source | 2 (the product and the shared library), plus one for each plant that compiles that file | `ninja -C <dir> -t commands \| grep -c -- '-c .*/<File>.cpp$'`, or `node .claude/tools/kit.mjs clean` | the size watch, past 8 targets |
| Compiles for a change to one header | at most twice the source files that include it | `touch <header> && ninja -C <dir> -n \| grep -c 'Building CXX'`; the files that include it are in `ninja -C <dir> -t deps` | by hand (`build-preflight`) |
| One build folder | 10 GB (`guards.disk.folderGb`) | `du -sh <dir>`, or `node .claude/tools/kit.mjs clean` | the size watch |
| All of a project's build output | 150 GB (`guards.disk.warnGb`) | `node .claude/tools/kit.mjs clean` | the size watch |
| A fresh worktree's build | at least 9 of 10 unchanged compiles from the cache (measured once: 260 of 260, 18 s against 224 s) | `node .claude/tools/cmake-shared.mjs measure -- <build command>` | `cmake-shared measure`, and `compile-cache` for the cache itself |

## When a measure goes back over its target

Log it as a bug (the project's `bugs.md`, or `workflow-bugs.md` when the cause is in how the project builds) with the number, the command that gave it and the target. Fix it until the measure is back under the target. A slow or large build is never accepted as the machine being slow. When the cause is something the kit should have stopped, fix it in claude-packs with its test, and add the row here.
