<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# stage-guard

`stage-guard`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/stage-guard.mts)

PreToolUse (Bash): stage files by name, never everything at once, and never secrets. `git add -A`, `git add .`, `git add --all` and `git commit -a` sweep build output, renders, scratch files and keys into history. Exit 2 refuses the command. `--selftest` proves it. On the hook contract (typescript order W4). The sweep law is git-guard's own (`house`, called for the git add and git commit parts of the command, in a tree it is told is clean): one law, one copy. What git-guard does not hold stays here: the wider sweeps (`add -u`, `add *`, `add :/`, `commit --all`) and the secret and key files.

## When it runs

- PreToolUse, on `Bash`
