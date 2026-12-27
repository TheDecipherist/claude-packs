<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rules-reach-the-shell

`rules-reach-the-shell`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/rules-reach-the-shell.mts)

Gives a rule scoped by `paths:` to a session that reads or writes its files through the shell, once per session, and logs it, since Claude Code's own path matching for Bash is not dependable; refuses nothing

rules-reach-the-shell (PreToolUse, Bash; 2.0.0): a rule scoped by `paths:` reaches a session that touches its files through the shell. Claude Code loads a path-scoped rule when a tool touches a matching file, and for Bash only when its own reading of the command happens to match: supernova2_monitor's W0.2 task did all 21 calls in Bash (cat build.md, python heredoc edits, cat >> docs/versions.md) and plan-and-logs and commit-says-why never loaded, while the supervisor's `cat .../workorder.md` loaded 51 (KWB-next, 2026-11-14). For each project file a Bash command reads through a content reader (cat, head, sed ...) or writes, outside .claude/, every rule whose globs match it and that this session has not loaded yet is given to the model whole, as the call's additional context, and logged in rules.jsonl with why "shell_path_match", as rule-log logs a harness load. Refuses nothing.

## When it runs

- PreToolUse, on `Bash`
