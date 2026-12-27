<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sh-quote-arguments

`sh-quote-arguments`, a lesson check of the `shell` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell/checks/sh-quote-arguments.json)

An unquoted variable splits on spaces and expands globs, so a path with a space becomes two arguments.

The rule it holds: [shell-strict-and-quoted](../../rules/shell/shell-strict-and-quoted.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
^[^#\"'\n]*\b(?:cp|mv|rm|cat|cd|mkdir|touch|chmod|chown|source)\s+[^\"'\n#]*\$[A-Za-z_{]
```

## Refused

```
cp $src $dst
```

## Passes

```
cp "$src" "$dst"
```
