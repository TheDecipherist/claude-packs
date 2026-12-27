<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sh-no-parse-ls

`sh-no-parse-ls`, a lesson check of the `shell` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell/checks/sh-no-parse-ls.json)

ls output breaks on spaces and newlines. A glob does not.

The rule it holds: [shell-strict-and-quoted](../../rules/shell/shell-strict-and-quoted.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
\bfor\s+\w+\s+in\s+\$\(\s*ls\b|\bls\b[^|\n]*\|\s*(?:while|xargs)\b
```

## Refused

```
for f in $(ls *.txt); do echo "$f"; done
```

## Passes

```
for f in *.txt; do echo "$f"; done
```
