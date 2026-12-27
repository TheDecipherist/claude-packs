<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sh-no-eval

`sh-no-eval`, a lesson check of the `shell` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell/checks/sh-no-eval.json)

eval runs whatever a variable holds, with the script's rights.

The rule it holds: [shell-strict-and-quoted](../../rules/shell/shell-strict-and-quoted.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
^[^#\n]*(?:^|[;&|\s])eval\s
```

## Refused

```
eval "$cmd"
```

## Passes

```
"$@"
```
