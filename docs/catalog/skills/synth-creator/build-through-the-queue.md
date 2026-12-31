<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# build-through-the-queue

`build-through-the-queue`, a skill of the `synth-creator` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/synth-creator/skills/build-through-the-queue/SKILL.md)

> Use when about to compile, run ctest, or run a program from a build folder, or when build-guard refused a command.

Always do:
1. Use the project's wrapper first: the `build` and `test` commands in `.claude/layout.json`. Otherwise run `node .claude/tools/buildq.mjs <command>`.
2. The queue waits for the load governor by itself, and on a machine other projects load it can wait 20 minutes before it starts; `--status` shows the slots. Start every build and test run through the queue as a background job from its first call, with its output in a file, and do other work until it ends: a foreground call is ended at the harness's time limit, and the job started again joins the back of the queue (KWB-310: two task turns lost every build this way at load 17 to 46).
3. Every session, the lead's as an agent's, builds only the targets the change needs (`--target X --target Y`) and runs only its tests (`-R 'pattern'`, at most 30). A landing's gate is the tests the branch reaches, so it builds their targets and no more (KWB-535: a lead built all 26,016 steps to gate a landing that needed a handful). A build or test run of everything is the user's to ask for, in that turn's prompt; build-guard refuses it otherwise.
   A compile or a link (cmake --build, ninja, make, xcodebuild) has its own lane beside test runs, so a short rebuild starts while tests run (KWB-662); compiles queue against each other, and test runs against each other.
   The queue hands each build its share of the cores, `(cores - 1) / builds running`, on its command line and says the count (name a `-j` only to take fewer), and it holds a long test run while the load is high (KWB-582).
4. An agent started as `KIND: light` does not build or run tests: do the light part, and say in the report what needs building.

5. End a build's command with the build's own status. A background job reports its last command's status: a build followed by `echo` or `tail` reports theirs, and a stale binary reads as a pass. Keep the output in a file and read the build's exit.
6. Read ctest's per-test lines: `***Not Run` is a target that was never built, not a failure of the unit. Build it.
7. Before a build, check no generation job is still alive. A "built" that did not relink means: delete the generated binary-data folder and reconfigure.

Never do:
- Run `cmake --build`, `ctest`, `make`, `ninja`, `xcodebuild`, or a program from a build folder straight from the shell.
- Wrap a build in a wait loop.
- Build every target, as an agent or the lead, unless the user's prompt that turn asks for a full run.
