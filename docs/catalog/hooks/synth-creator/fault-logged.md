<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# fault-logged

`fault-logged`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/fault-logged.mts)

Sends a turn back once when its reply admits a fault that no bug log entry records

fault-logged: a turn whose last reply admits a fault in the work ends only when this turn added an entry to the project's bug log or workflow-bug log (the fault is logged before it is fixed, and a fault told in a reply and never written is gone with the session). A Stop hook. The admission is read from the reply's own words: a bug found, a hook that blocked correct work, a red test that could not be explained, work lost. A sentence about a planted fault or an expected failure ("the planted fault turned the gate red", "the test failed as expected", "seen red without the fix", "red first") is the method working, never an admission. The log paths are `files.bugs` and `files.workflowBugs` in `.claude/layout.json` (defaults bugs.md and workflow-bugs.md); a log entry is any write to either file in the turn, or lines added to either in any of the project's worktrees since the turn began, which is how an entry a script wrote is seen (../base lib/bug-logs.mts). It never loops: it sends a turn back once, and a turn already sent back (stop_hook_active) ends. node fault-logged.mjs --selftest

## When it runs

- Stop
