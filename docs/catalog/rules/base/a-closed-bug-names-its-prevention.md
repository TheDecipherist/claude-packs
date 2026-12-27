<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A closed bug names its prevention, or says why there is none

`a-closed-bug-names-its-prevention`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/a-closed-bug-names-its-prevention.md)

A bug closed with a cause and a fix, and no word on what stops it coming back, is met again in the next project: 400 closed rows of the kit's log and thousands in the projects' own say what was done, and only some say what now catches it, in no fixed place. The index of past bugs (`bug-index`) can only tell a run that the kit already prevents a fault if the entry says so (KWB-448).

Always do:
- Close a bug in `bugs.md` or `workflow-bugs.md` with a `Prevention:` in its entry, one of:
  - `Prevention: kit: <hook|rule|skill|check id> @ <kit commit>`: the kit holds the fix; the commit is the one that landed it (in the kit's own log it may be left off: the index reads it from the log's history).
  - `Prevention: project: <path>`: this project holds it (its test, its tool, its gate), at that path.
  - `Prevention: none: <why>`: nothing can or should stop it (not a fault, a one-off, a thing the owner decided).
- Leave an entry that is still open with no `Prevention:`; the index reads it as `open`.
- Run the `learn-as-you-go` skill when the hook says an entry repeats an earlier one: it decides the form of the prevention and whether it belongs in the kit.

Never do:
- Move a bug to Fixed or `[closed ...]` with no `Prevention:`: the check `a-closed-bug-names-its-prevention` refuses the write.
- Write `Prevention: kit:` for a fix that is only in this project, or `project:` for one that would recur in other builds.

## Check
The check `a-closed-bug-names-its-prevention` refuses a write that adds a closed or Fixed entry (`[closed ...]`, `[fixed ...]`, `**Fixed**`) to `bugs.md` or `workflow-bugs.md` with no `Prevention:` of `kit:`, `project:` or `none:`. `learn-as-you-go` reads the field, and the index of past bugs (`docs/bug-index.md`) answers from it.
