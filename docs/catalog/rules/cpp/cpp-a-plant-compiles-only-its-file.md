<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A test plant compiles only the file its fault lives in

`cpp-a-plant-compiles-only-its-file`, a rule of the `cpp` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/cpp/rules/cpp-a-plant-compiles-only-its-file.md)

A test-plant target (a test tool with one planted fault behind a define) that lists the app's sources compiles the whole app and its framework modules again. One project had 66 targets compiling the same editor sources: 65 GB of objects in one build folder, 36,924 compile steps, and 13,845 compiles for a change to one header. Three worktrees of it filled the disk every few days. With the sources compiled once, the objects of those tools fell from 62.6 GB to 1.7 GB, the compile steps to 8,193 and the header change to 564 compiles, and every plant still failed on its own line.

Always do:
- Compile the app's sources for the test tools once, as one OBJECT library, and every test tool links its objects.
- Compile the framework's modules for the test tools once, as one STATIC library.
- Give a plant target only the file its fault lives in, with its define, and filter the object of the source it replaces out of the shared list (`$<FILTER:$<TARGET_OBJECTS:lib>,EXCLUDE,/Name\\.cpp\\.o$>`), so nothing is defined twice.
- Keep the shipped product's own compile: its definitions differ from the test tools', and it gets no plant define.
- Fail the configure when a target other than the product and the shared library compiles the app's main source.
- Prove each plant still fails on its own line after moving it onto the shared objects.

Never do:
- List the app's sources, or a variable holding them, in a plant or gate target.
- Compile the framework's modules into each test tool.

## Check
The size watch and `kit.mjs clean` name a source compiled by more than 8 targets (`lib/build-census.mjs`). The `build-preflight` skill counts the targets that compile the app's main source. The measures and their targets: `.claude/skills/build-preflight/build-speed-and-size.md`.
