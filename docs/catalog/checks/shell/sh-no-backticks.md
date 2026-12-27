<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sh-no-backticks

`sh-no-backticks`, a lesson check of the `shell` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell/checks/sh-no-backticks.json)

Backticks do not nest and hide in quoted text. $(...) does the same thing, and reads.

The rule it holds: [shell-strict-and-quoted](../../rules/shell/shell-strict-and-quoted.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
^[^#'\n]*`[^`\n]+`
```

## Refused

```
now=`date`
```

## Passes

```
now=$(date)
```
