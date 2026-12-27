<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# suite-once

`suite-once`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/suite-once.mts)

Refuses the whole test suite unless the user's prompt asks for a full run

suite-once (PreToolUse, Bash): the whole test suite runs only when the user asks for a full run (one agent ran all 425 tests on 1 core; KWB-41: a session ran the kit's suite again and again, 12 minutes each, on code that had not changed; 1.3.0: a UI change that touched neither the engine nor its reference model waited over an hour on a C++ project's whole suite to land). The gate before landing and before a release is the tests the branch's changes reach, against the trunk (rule: test-only-what-changed; skill: pick-tests). A whole-suite command (`npm test`, `pnpm|yarn|bun test`, a bare `ctest`, `cargo test` with no name, the project's "commands".test in layout.json with any options after it, a build wrapper's `build.sh test`: KF-23) is refused unless the user's prompt that started the turn asks for one ("run the full suite"). Named tests (`npm test -- a.test.mjs`, `ctest -R x`) and the changed-only run are always allowed. `--selftest` proves it. A judge on the hook contract (typescript order W4): the event and its context in, a Verdict out, nothing written.

## When it runs

- PreToolUse, on `Bash`
