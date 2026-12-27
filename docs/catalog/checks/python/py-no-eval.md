<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# py-no-eval

`py-no-eval`, a lesson check of the `python` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/python/checks/py-no-eval.json)

eval and exec run whatever text they are given.

The rule it holds: [python-errors-and-resources](../../rules/python/python-errors-and-resources.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
^[^#\n]*(?<![\w.])(?:eval|exec)\(
```

## Refused

```
value = eval(text)
```

## Passes

```
value = json.loads(text)
model.eval()
```
