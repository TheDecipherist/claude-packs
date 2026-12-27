<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# add-lesson-check

`add-lesson-check`, a skill of the `base` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/base/skills/add-lesson-check/SKILL.md)

> Use when a bug was just fixed, when a mistake repeats, or when the user says to make sure something never happens again.

Run this after the fix is in, not before.

Always do:
- Write one file per lesson: `.claude/checks/<id>.json` with `id`, `why`, `rule`, `globs`, `exclude`, `pattern`, `code`, `bad`, `good`. In the kit itself the file goes in the pack's `checks/` and `doctor` runs its `bad` and `good`.
- `bad` is the smallest snippet showing the bug as it actually appeared. `good` is the fixed form.
- Set `"code": true` for C/C++/JS/TS, so comments and strings are ignored.
- A pattern that must not read comments runs on code with them blanked: that is `"code": true` above.
- Run `node .claude/hooks/lesson-checks.mjs --selftest` and keep refining the pattern until it reports OK. The check must catch `bad` and pass `good`.
- If the lesson is a *law* (it applies beyond this one pattern), also add or extend the matching `.claude/rules/*.md` file, and point `rule` at it.
- Log the bug and the new check in the project's bugs file.

Never do:
- Write a check that a regex can't express reliably. Say so instead, and propose a unit test or render test as the check.
- Widen a pattern until it flags correct code in the repo. Run the selftest, then grep the repo for false positives.
- Put the lesson only in memory or CLAUDE.md. A lesson without a check is a note, not a fix.

## Output
State the check id, what it blocks, and the selftest result in one or two lines.
