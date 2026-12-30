---
# concepts: tests, cpp, python, go, rust, js
paths:
  - "test/**"
  - "src/**/*.cpp"
  - "src/**/*.h"
  - "src/**/*.hpp"
  - "src/**/*.mm"
  - "tests/**/*.cpp"
  - "tests/**/*.h"
  - "packs/**/*.cpp"
  - "packs/**/*.h"
  - "src/**/*.{js,mjs,cjs,jsx,ts,tsx,mts,cts}"
  - "tests/**/*.{js,mjs,cjs,ts,tsx,mts,cts}"
  - "test/**/*.{js,mjs,cjs,ts,tsx,mts,cts}"
---

# A bug fix starts with a test that fails for that bug

<constraints>
Always do:
- Before touching the code, write the smallest test or probe that reproduces the bug: a render, a parameter sequence, a MIDI file, a state load.
- Run it and see it fail for the reported reason: `node .claude/tools/test-verdict.mjs --red <test-name>` must say `RED_CONFIRMED`.
- Freeze what defines "fixed" before the fix, where the project has `freeze.mjs`: `node .claude/tools/freeze.mjs on "bug <id>" <test file> <golden files>`.
- Fix the code until the same test passes, then run the tests the fix reaches (`pick-tests`), then unfreeze.
- Keep the test in the suite forever. That is what stops the bug coming back.
- Leave a case that is red for another open bug's fault in the gate, but never silently: set it aside by name, with its reason and its end (the other bug's id, and the fix that turns it back on), as an exemption the gate lists. That is not editing the target to make the fix pass; the case still runs and is still reported.
- Where the project has a standing word for held decisions ("every d-n takes its recommended option"), take the recommended option for the set-aside case, record it, and close the fix; where it has none, stop and ask once, with the bug, the case and the recommendation named.

Never do:
- Fix first and write the test after. A test written against the fix proves nothing.
- Drop, loosen or silence a case without a name, a reason and an end, or edit the test, the golden render or the fingerprint to make the fix pass. If the target is wrong, stop and ask.
- Call a bug fixed because the symptom went away once by ear.
</constraints>

## Check
- The `frozen-files` hook refuses edits to frozen files.
- `test-verdict.mjs --red` exits 1 if a test that must fail passes.
