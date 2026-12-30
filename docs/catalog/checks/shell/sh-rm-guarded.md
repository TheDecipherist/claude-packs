<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sh-rm-guarded

`sh-rm-guarded`, a lesson check of the `shell` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell/checks/sh-rm-guarded.json)

An empty variable turns `rm -rf "$dir/"` into a delete from the root. `${dir:?}` stops the script instead.

The rule it holds: [shell-strict-and-quoted](../../rules/shell/shell-strict-and-quoted.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
\brm\s+-[a-zA-Z]*[rR][a-zA-Z]*\s+\"?\$\{?\w+(?!\w*:\?)\}?
```

## Refused

```
rm -rf "$dir/build"
```

## Passes

```
work=$(mktemp -d)
rm -rf "${work:?}/build"
```
