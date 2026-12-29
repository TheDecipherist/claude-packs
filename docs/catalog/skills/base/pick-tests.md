<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# pick-tests

`pick-tests`, a skill of the `base` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/base/skills/pick-tests/SKILL.md)

> Use when a change is ready to check, before running any test, or when a test run is about to take minutes.

Always do:
1. List what changed: `git diff --name-only <base>` and the new files. While working the base is the last commit; to gate a landing or a release it is the trunk the branch lands on (`origin/<trunk>`), so the gate covers the whole branch.
2. Use the project's own command when `.claude/layout.json` `commands` has one (`test-changed`, `test-one`): it knows the map.
3. A C++ project built with CMake and Ninja asks its build (the cpp pack): `node .claude/tools/ctest-reach.mjs <build dir> <base ref>` names the reached tests, `--batch 30` gives them as `ctest -R` patterns of at most 30, `--why <test>` the changed files that reach one. Never guess the list; its header says what it cannot see. A project with a coupling map runs its `coupling.map` test when a mapped element's files change.
4. Without either, choose by reach: the test beside the file, the tests that import it, the tests that name it. A shared helper reaches its callers' tests.
5. Run those, by name. Keep the output in a file.
6. When one fails, fix it and run that one again, not the set.
7. Say which tests ran and why, and what was not run.

Never do:
- Run the whole suite to check a change, to land or to release: it runs only when the user asks for a full run (`test-only-what-changed`).
- Count a run as proof of a change it does not reach.
