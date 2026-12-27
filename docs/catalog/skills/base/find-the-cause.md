<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# find-the-cause

`find-the-cause`, a skill of the `base` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/base/skills/find-the-cause/SKILL.md)

> Use when something is broken, failing, flaky or slow and the cause is not yet known, or when a second fix for the same symptom is about to be tried.

A fix tried before the cause is known hides the symptom or moves it, and the next person starts from a worse place.

Always do:
1. Read the whole error, the log around it and the last change to that code (`git log -p -- <file>`) before forming an idea.
2. Build one command that shows this fault and nothing else: a failing test, a request with a saved body, the program on a saved input, a headless browser script, a replay of a captured event. Run it and see it fail for the reported reason.
3. Make it quick and steady: seconds, not minutes; a fixed clock, a seeded random, its own folder. For a fault that comes and goes, loop it and raise its rate until a run tells you something.
4. Halve the distance: the last good commit (`git bisect run <the command>`), the input cut in half, one part of the chain replaced. At each border between parts, print what goes in and what comes out, and find the first border where it is wrong.
5. Write down one cause at a time with what would prove it wrong, then run that. Change one thing per run, and take back what did not matter.
6. Say the cause in one sentence that explains every symptom seen. If one is left over, the cause is not found.
7. Fix it by `bug-fix-starts-red`: the command from step 2 becomes the test. Then look for the same mistake elsewhere, and remove every line added to look.

Never do:
- Change code to see if it helps, or add a retry, a sleep or a null check where the cause is unknown.
- Go past a third failed fix: stop, say what was tried and what each run showed, and question the design with the user.
- Print a secret while looking: name the field, never its value.
- Claim a cause when no command shows the fault. Say so, and ask for the missing piece: a log, the input, access to where it happens.
