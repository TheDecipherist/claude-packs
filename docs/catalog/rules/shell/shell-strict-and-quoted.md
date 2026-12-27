<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Shell fails loudly and quotes everything

`shell-strict-and-quoted`, a rule of the `shell` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/shell/rules/shell-strict-and-quoted.md)

Always do:
- Start a script with `set -euo pipefail`. A file that is only sourced leaves that to its caller.
- Quote every expansion: `"$file"`, `"${list[@]}"`.
- Use `$(...)`, never backticks.
- Guard a variable in a delete: `rm -rf "${dir:?}/build"`.
- Make a temp file with `mktemp`, and remove it with `trap`.
- Stop what you start: after `child &`, `trap 'kill "$pid" 2>/dev/null' EXIT INT TERM`.
- Keep a program in its own file: a script that needs Python or Node calls a file, which can be linted and tested.
- Run `shellcheck` where the project has it.
- Verify a write by its artefact and the exit code, never by an `echo` after `;`: `cmd; echo done` says done whatever `cmd` did. Say which you checked.
- After a rename by `sed`, grep the quoted literals too: a blanket rename rewrites string literals (`"pp"` became `"Samples::pp"`).
- Test a hook's scan with input over 64 KB.

Never do:
- Use `eval`, or pipe a download into a shell.
- Parse `ls`: use a glob.
- Write to a fixed path in `/tmp`.
- End a pipeline under `pipefail` with `grep -q`: past the pipe size it reports no match. Use `grep >/dev/null`.

## Check
`sh-strict-mode`, `sh-no-backticks`, `sh-no-eval`, `sh-no-parse-ls`, `sh-rm-guarded`, `sh-quote-arguments`, `sh-no-pipe-to-shell`, `sh-mktemp`, `sh-no-program-in-heredoc`.
