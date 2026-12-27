<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A script stops only the processes it started

`kill-only-your-own`, a rule of the `shell` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/shell/rules/kill-only-your-own.md)

`pkill -f "Google Chrome for Testing"` in one export script killed the renderer of every other session on the machine. A shared machine has other work on it.

Always do:
- Record the process id of what the script starts (`child & pid=$!`) and stop that id, with its children (`pkill -P "$pid"`).
- Start a headless tool with its own profile or its own port, so what belongs to it can be told apart.

Never do:
- `pkill`, `killall` or `kill $(pgrep ...)` by program name or by a pattern of the command line.
- Stop a process the script cannot show it started.
