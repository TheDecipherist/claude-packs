<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# protect-vendor

`protect-vendor`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/protect-vendor.mts)

PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): code this project did not write is read-only, to every route that writes (WB-69): a tool, or a shell command that writes, copies, moves or deletes there. - Vendored and generated code (JUCE, third_party, _deps, build output) and the project's own read-only paths (.claude/layout.json "protected"). Agents "fixing" a bug inside JUCE is a reported failure mode; fix our code or wrap the library instead. - COPY TREES: every layout folder whose "kind" is "copy" (another project's code, copied unchanged and proved, from the copy-and-prove skill). Let through: git, and the project's sanctioned copy tools, run as `python3 <tool>`: .claude/layout.json "guards": { "copy": { "tools": ["tools/copy_x.py", ...] } }. A new copy tree is guarded the moment its folder is declared with "kind": "copy". One law, read-only paths: the separate copy-tree guard (copy-tree-guard.py) is merged in here. A path in an agent worktree (.claude/worktrees/<name>/...) is judged as the same path in the project. A nested clone under build/_deps is vendored code too (Sub37 WB-2: checkoutRoot counts only this repo's worktrees). `--selftest` plants a write into each kind of read-only path and lets the allowed ones through. On the hook contract (typescript order W4): a judge; its rows plant writes into each kind of read-only path with no process folder change (the law takes the project and the environment it judges in).

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
