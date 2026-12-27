<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# reuse-hint

`reuse-hint`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/reuse-hint.mts)

Shows functions the repo already has when the prompt names them

UserPromptSubmit: repetition is cheapest to stop before a line is drafted. When a prompt's words name something the repo already has, what exists goes in front of the prompt, so it is called and never written again. Only real matches, six at most; a prompt that matches nothing adds nothing. A judge on the hook contract (W4): it says what exists on stdout (`say`), refuses nothing and writes nothing into the project. `--selftest` proves it.

## When it runs

- UserPromptSubmit
