<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# py-no-bare-except

`py-no-bare-except`, a lesson check of the `python` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/python/checks/py-no-bare-except.json)

A bare except also catches KeyboardInterrupt and SystemExit, and hides every bug in the block. Catch the exception you expect, by name.

The rule it holds: [python-errors-and-resources](../../rules/python/python-errors-and-resources.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
^\s*except\s*:
```

## Refused

```
try:
    run()
except:
    log()
```

## Passes

```
try:
    run()
except ValueError:
    log()
```
