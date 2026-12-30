<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A code generator runs when an input changed, and only then

`cpp-generators-declare-their-inputs`, a rule of the `cpp` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/cpp/rules/cpp-generators-declare-their-inputs.md)

A project's twelve generators ran on every build and rewrote their headers, so touching one `.cpp` took 253 s and 68 compiles where one compile and two links were due. Their outputs were `SYMBOLIC` with no `BYPRODUCTS`, which makes CMake leave `restat` off, so ninja could not stop at an unchanged header.

Always do:
- Give each generator an `add_custom_command` whose `OUTPUT` names the files it writes, and name every input in `DEPENDS`: the data file, the generator's own script, and every module of the project that script imports.
- Write an output only when its content changed (compare first, or write beside it and `cmake -E copy_if_different`).
- Resolve what a generator reads from the environment at configure, so a shell without the variable cannot empty the headers.
- After the build setup changes, measure it: `node .claude/tools/build-idle.mjs <build folder>` on a folder just built (a build with nothing changed does no work), and `--touch <one .cpp>` (one compile and its links).

Never do:
- Mark a generated file `SYMBOLIC` without `BYPRODUCTS`, or make a generator an `add_custom_target(... ALL)` that compiles depend on: it runs on every build, and everything after it with it.
- Rewrite a header whose content did not change.
