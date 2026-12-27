<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# build-guard

`build-guard`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/build-guard.mts)

build-guard (PreToolUse, Bash): no heavy job takes the whole machine.

"nothing should be able to take the entire system". Five agents each compiling with -j18 at once put ~90 jobs on 18 cores and every build took hours. Every compile and test run goes through the machine-wide queue .claude/tools/buildq.mjs (two at a time; the kit ships it, KF-1). This refuses (exit 2) a heavy command started any other way, an agent's build or test run of everything (a polling loop is base's no-polling hook, KWB-204), and any build from an agent started as `KIND: light` (~/.claude/agent-cap-state.json keeps the kinds).

Allowed: a command run as `node .claude/tools/buildq.mjs <cmd>` (or a `buildq` on the path), or through a project's own wrapper that calls buildq (for example `bash tools/build.sh ...`, the `build` and `test` commands in .claude/layout.json). Configuring (`cmake -B build`) is light and allowed. Text that only MENTIONS a command (inside a heredoc, a quoted string, a commit message) is never read as running it. A project with its own PreToolUse dispatcher (.claude/hooks/pre.js) is left to it.

node build-guard.mjs --selftest   (lib/build-guard-selftest.mts) On the hook contract (typescript order W4): a judge; the project, the home and the folder come from the event's context.

## When it runs

- PreToolUse, on `Bash`
