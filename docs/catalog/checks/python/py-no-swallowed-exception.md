<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# py-no-swallowed-exception

`py-no-swallowed-exception`, a lesson check of the `python` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/python/checks/py-no-swallowed-exception.json)

An exception caught and dropped is a failure nobody will ever see. Handle it, log it, or let it rise.

The rule it holds: [python-errors-and-resources](../../rules/python/python-errors-and-resources.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
^\s*except\b[^\n]*:\s*(?:#[^\n]*)?\n\s*pass\b|^\s*except\b(?:\s+\(?(?:Exception|BaseException)\b[^\n:]*)?:[ \t]*(?:pass|continue|return\b(?:[ \t]+(?:None|True|False|0|1|\[\]|\{\}|""|''))?)[ \t]*(?:#[^\n]*)?$
```

## Refused

```
try:
    run()
except ValueError:
    pass
try:
    run()
except Exception: return 0
```

## Passes

```
try:
    run()
except ValueError as e:
    log.warning(e)
try:
    run()
except FileNotFoundError: return None
```
