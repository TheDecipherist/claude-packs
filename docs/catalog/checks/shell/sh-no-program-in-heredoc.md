<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sh-no-program-in-heredoc

`sh-no-program-in-heredoc`, a lesson check of the `shell` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell/checks/sh-no-program-in-heredoc.json)

A program in a heredoc cannot be linted, tested or reused. Give it its own file and call it.

The rule it holds: [shell-strict-and-quoted](../../rules/shell/shell-strict-and-quoted.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
\b(?:python3?|node|ruby|perl)\s+(?:-\w+\s+)*-(?:\s[^\n]*)?<<
```

## Refused

```
python3 - "$out" <<'EOF'
print(1)
EOF
```

## Passes

```
python3 tools/read_out.py "$out"
```
