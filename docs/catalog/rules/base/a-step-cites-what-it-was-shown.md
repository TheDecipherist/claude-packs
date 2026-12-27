<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A step or a brief cites the past bugs it was shown

`a-step-cites-what-it-was-shown`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/a-step-cites-what-it-was-shown.md)

A task that starts without a look at the log of past bugs repeats them: an unpack tool that refused anything outside /tmp met a guard that refused /tmp, a collision two projects' logs already described (KWB-449). `check-before-doing` prints the matches at the step's making line and at an Agent brief; the step says what it did with them.

Always do:
- Read the matches `check-before-doing` printed before the first write.
- Cite them in the step's making line in `build.md` or in the brief: `checked: <ids> apply; none apply` (the ids that apply, and that the others were read and do not).
- Take a match whose prevention is `kit:` and whose commit the installed kit holds as done: do not apply the fix again. When only a newer kit holds it, update the kit.

Never do:
- Start a step or brief an agent and skip a match without saying so.
- Apply by hand a fix the kit already carries, or remake one a project already holds.
