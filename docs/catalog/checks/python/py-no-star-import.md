<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# py-no-star-import

`py-no-star-import`, a lesson check of the `python` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/python/checks/py-no-star-import.json)

A star import hides where a name came from, and any new name in that module can silently replace one of yours.

The rule it holds: [python-errors-and-resources](../../rules/python/python-errors-and-resources.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
^from\s+\S+\s+import\s+\*
```

## Refused

```
from helpers import *
```

## Passes

```
from helpers import load, save
```
