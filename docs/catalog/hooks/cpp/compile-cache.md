<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# compile-cache

`compile-cache`, a hook of the `cpp` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/cpp/hooks/compile-cache.mts)

PreToolUse (Bash): every C and C++ build compiles through the shared compiler cache (KWB-112). A C++ project in worktrees compiled everything again in each: the Matrix-12's first build in a new worktree was 1,241 to 1,554 compile steps (JUCE included) for a change to one file, while ccache sat installed and unused. This refuses a build (`cmake --build <dir>`, `ninja -C <dir>`, through the build queue or not) of a folder whose CMakeCache.txt names no ccache launcher, when ccache is installed, and names the lines that fix it. A folder not configured yet, a project with no C++ and a machine without ccache pass. The rule builds-share-one-compiler-cache says why. It also watches the cache (KWB-581), at a session's start and on a build it lets through: nearly full, or entries thrown out since the last look, is said once a session with the command that raises it. It never blocks for that (lib/ccache-watch.mts). A build of a folder that cannot build (CMakeFiles gone, a compiler or header folder that is stale) is refused with the reconfigure (KWB-592, lib/build-tree.mts). With it, the project's build output past `guards.disk.warnGb` (KWB-590, lib/disk-watch.mts). `--selftest` proves it.

## When it runs

- PreToolUse, on `Bash`
- SessionStart
