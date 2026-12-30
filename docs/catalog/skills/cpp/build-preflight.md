<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# build-preflight

`build-preflight`, a skill of the `cpp` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/cpp/skills/build-preflight/SKILL.md)

> Use when a C or C++ project is about to have its first build, in a new worktree, when its CMake setup changes, when a build seems slow, or when compile-cache refused a build.

Reuse a built build folder first (`kit.mjs worktree add` does); a fresh worktree's first build is the slow path. A cleanup keeps the reuse pool (the base worktree and the `guards.disk.keepBuilt` newest built, 3), goes oldest first, and raises a full compiler cache before deleting objects.

A build's cost is mostly work it did not need to do: files compiled again in every worktree, a framework built into every target, tests run for code the change never touched. Answer these with numbers before the build, and write the answers down (the step's evidence folder).

The build measures, the targets a project is held to and how to take each are in `build-speed-and-size.md`, beside this file. A measure back over its target is logged as a bug and fixed until it is back under.

Always do:
1. **What am I building?** List the targets the change needs and count their compile steps: `ninja -C <dir> -n <targets> | grep -c Building` (a dry run compiles nothing). Count the files the branch changed: `git diff --name-only origin/main`. Write both numbers down. A build that will compile hundreds of files for a change to a few is a missing reuse.
2. **Is the compiler cache wired and hitting?**
   - The build folder's `CMakeCache.txt` names a ccache launcher (`grep COMPILER_LAUNCHER <dir>/CMakeCache.txt`); if not, add the lines `compile-cache` prints and configure again.
   - `CCACHE_BASEDIR` is the source root, so another worktree's same file hashes the same.
   - Prove it: `ccache -z`, build in a second worktree, `ccache -s`. Most compile steps should be hits; a low hit rate means the paths or flags differ between worktrees.
   - `ccache -s` also shows the cache size against its limit: a full cache evicts what the next worktree needs (`ccache -M <size>`, on the user's yes).
   - The kit does the setup and the watch: `node .claude/tools/kit.mjs machine install` sets `base_dir`, `hash_dir = false` and the size; `compile-cache` says when the cache is nearly full or began to evict. Pass that on to the user, with its command.
   - A folder that cannot build is refused by `compile-cache` with the reconfigure to run: its `CMakeFiles` gone, its cached compiler gone, or a cached SDK include of another developer folder than the compiler's (after `xcode-select` changed). Run the line it prints.
3. **Is a large dependency built once?**
   - Configure through the kit: `node .claude/tools/cmake-shared.mjs configure <cmake arguments>` passes one machine-wide source per pinned framework and names what it cannot share. An existing folder moved onto it compiles the framework once more.
   - Measure: `node .claude/tools/cmake-shared.mjs measure -- <build command>` says how many compiles came from the cache and how many ran, and warns when they are far past the change.
   - A fetched framework comes from one shared source folder (`-DFETCHCONTENT_SOURCE_DIR_<NAME>=...`), never fetched per worktree.
   - Where the framework allows it, it is its own static library that every target links. For JUCE: one static library target of the modules the project uses, linked by the plugin, the standalone and every gate, not `juce_add_*` sources in each target.
   - Heavy headers it includes everywhere are precompiled (`target_precompile_headers`), where the compiler supports it.
4. **How many targets compile the app's main source?** `ninja -C <dir> -t commands | grep -c -- '-c .*/<MainSource>.cpp$'`. The product and one shared library are two. More is the fault of the rule `cpp-a-plant-compiles-only-its-file`: a plant or gate target compiling the app again.
5. **Is the build within the machine's budget?** Ninja, through the project's build queue, never `-j` above what the queue allows.
6. **Will the tests run only what the change reaches?** One test binary that holds every check runs them all for any change: name it as a candidate to split by area. A gate's twin (the planted run) that repeats the clean checks before its plants does the clean run twice.
7. **Write the estimate**: compile steps expected, and the test time the reached tests took last time. After the build, compare: more work or more time than estimated, by far, is something to find out, not to wait out.
8. **Was a source file added?** A source list made with a glob is read at configure time: configure again after adding or removing a file, and a plain rebuild is not enough.

Never do:
- Start a project's first build, or a new worktree's, without step 2's answer.
- Call a build slow and move on: count its compile steps against what the change touched.
- Copy a cache, a prebuilt library or a shared source into one worktree, where the others cannot reach it.

## Files beside it

- [build-speed-and-size.md](../../../../packs/cpp/skills/build-preflight/build-speed-and-size.md)
