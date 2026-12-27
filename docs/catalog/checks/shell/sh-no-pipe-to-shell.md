<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sh-no-pipe-to-shell

`sh-no-pipe-to-shell`, a lesson check of the `shell` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell/checks/sh-no-pipe-to-shell.json)

A download piped into a shell runs whatever the server sends, unread.

The rule it holds: [shell-strict-and-quoted](../../rules/shell/shell-strict-and-quoted.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
\b(?:curl|wget)\b[^\n|]*\|\s*(?:sudo\s+)?(?:ba|z|da)?sh\b
```

## Refused

```
curl -fsSL https://example.com/i.sh | sh
```

## Passes

```
curl -fsSL -o i.sh https://example.com/i.sh
```
