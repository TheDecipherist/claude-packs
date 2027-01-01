<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# governor-route

`governor-route`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/governor-route.mts)

Puts a heavy command (a build, a test run, a fuzzer, an install, the soak) through `governed`, which waits for the load governor's grant and runs it with the cores it was granted; holds a governor slot for each agent started

governor-route (typescript order W8.8 item 4): everything heavy runs through the load governor, also what did not ask. PreToolUse Bash      a heavy command (the table in lib/heavy-commands.mts: builds, test runs, fuzzers, installs, the soak and replay scripts, and a Python script that runs a batch of its own, KWB-636) is rewritten through `.claude/tools/governed.mjs` by `updatedInput`, so it waits for its slots and runs with the concurrency it was granted. Claude Code checks its permission rules against the rewritten command; no permissionDecision is given, so the user's own rules still decide. A light command, a command already governed and a pipe whose heavy part is not first are left alone. A queue tool (buildq, governed, load) of a worktree on an older kit is swapped for the main checkout's newer one (lib/queue-tool.mts, KWB-694). PreToolUse Agent     an agent's start holds one slot (lib/governor-agents.mts), waiting for one when the budget is full, and is refused with the governor's answer when none comes in time. SubagentStop         the session's oldest agent slot is freed. The governor's state is the machine's (the user's cache folder), never the project's: this hook writes nothing in the project.

## When it runs

- PreToolUse, on `Agent|Task`
- PreToolUse, on `Bash`
- SubagentStop
