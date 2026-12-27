<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# py-none-by-is

`py-none-by-is`, a lesson check of the `python` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/python/checks/py-none-by-is.json)

`== None` calls __eq__, which a class can change. `is None` asks the real question.

The rule it holds: [python-errors-and-resources](../../rules/python/python-errors-and-resources.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
^[^#\n]*[=!]=\s*None\b
```

## Refused

```
if value == None:
    run()
```

## Passes

```
if value is None:
    run()
```
