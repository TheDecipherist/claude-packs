<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# learn-as-you-go

`learn-as-you-go`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/learn-as-you-go.mts)

When a new entry lands in a bug log, searches the index of past bugs and fixes and says when it repeats an earlier one: with that entry's prevention, and, when the kit already holds the fix, that the project's installed kit has it (never apply it again) or is older than it (update the kit). Quiet when nothing scores past the threshold (`docs/bug-index.md`)

learn-as-you-go (PostToolUse, a write to a bug log; KWB-448): when a new entry lands in bugs.md or workflow-bugs.md, it is searched in the one index of past bugs and fixes (lib/bug-index.mts). Past the threshold it says "this looks like a repeat of <id>: run learn-as-you-go" with the earlier entry's prevention: a `kit:` prevention means the fix exists in claude-packs, and when this project's installed kit (its lock's kitCommit) is older than the commit that fixed it, the answer is to update the kit, never to apply the fix again by hand. Nothing past the threshold: nothing said. A judge: it refuses nothing and writes nothing in the project. The log is the project's `files.bugs` / `files.workflowBugs`, else bugs.md and workflow-bugs.md; a new entry is one the cache did not hold for that log (a log seen for the first time is only read, so a whole old log is never told as new).

## When it runs

- PostToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
