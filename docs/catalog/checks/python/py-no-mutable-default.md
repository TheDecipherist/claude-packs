<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# py-no-mutable-default

`py-no-mutable-default`, a lesson check of the `python` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/python/checks/py-no-mutable-default.json)

A mutable default is made once and shared by every call, so one call changes the next.

The rule it holds: [python-errors-and-resources](../../rules/python/python-errors-and-resources.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
^\s*(?:async\s+)?def\s+\w+\([^)]*=\s*(?:\[\s*\]|\{\s*\}|set\(\)|dict\(\)|list\(\))
```

## Refused

```
def add(row, rows=[]):
    rows.append(row)
```

## Passes

```
def add(row, rows=None):
    rows = rows or []
```
