<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# check-before-doing

`check-before-doing`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/check-before-doing.mts)

Before a task starts (a `making:` line written into `build.md`, an Agent brief), searches the same index and prints the closest past bugs with their fixes and prevention, and which the installed kit already holds or only a newer kit does; quiet when the step or brief already cites `checked: ...` or nothing scores past the threshold

check-before-doing (PreToolUse; KWB-449): before a task starts, look in the one index of past bugs and fixes (lib/bug-index.mts). A task starts at three places: a `making:` line written into build.md (the making-line rule: the step's first write), an Agent brief (the hook cannot change the brief, so it prints the matches as context), and a work-order step, which is its making line too: the kit has no other hook at a step's start. The task's words are searched; the closest matches are printed with their fix and their prevention, and which of them the installed kit already holds (never apply those again) and which only a newer kit does (update first). Quiet when nothing scores past the threshold, and when the step or brief already cites what it was shown ("checked: ..."). A judge on the hook contract: it refuses nothing and writes nothing in the project; the index is cached, read once per call.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
- PreToolUse, on `Agent|Task`
