<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-zsh-only

`no-zsh-only`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/no-zsh-only.mts)

Refuses a zsh-only parameter expansion (`${(f)...}`, `${=VAR}`), which Claude Code's safety check cannot parse and stops for the user's approval on, stalling an unattended run; names the portable form

no-zsh-only (PreToolUse, Bash; 2.0.0): a zsh-only parameter expansion is refused before Claude Code's own safety check meets it. In supernova2_monitor (its WB-5) `C=(${(f)"$(git status ...)"})` could not be parsed by that check, which asked the user's approval even under skip-permissions: an unattended run, or one steered through a channel that cannot relay a prompt, stalls there until someone clicks. Refused: a `${` whose first character after the brace is a zsh flag group `(...)`, or one of `=`, `^`, `~` (word split, rc expansion, glob subst). `${VAR}`, `${#VAR}`, `${VAR:-x}` and `${VAR%x}` are POSIX and pass; quoted text and heredoc bodies are no commands. The refusal names the portable form: a list written out, or kept in a file and passed with --pathspec-from-file or xargs.

## When it runs

- PreToolUse, on `Bash`
