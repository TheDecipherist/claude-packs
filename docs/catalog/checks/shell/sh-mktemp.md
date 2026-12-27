<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sh-mktemp

`sh-mktemp`, a lesson check of the `shell` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell/checks/sh-mktemp.json)

A fixed path in /tmp collides with another run, and another user can plant it.

The rule it holds: [shell-strict-and-quoted](../../rules/shell/shell-strict-and-quoted.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
>>?\s*\"?/tmp/\w
```

## Refused

```
echo x > /tmp/out.txt
```

## Passes

```
out=$(mktemp)
echo x > "$out"
```
