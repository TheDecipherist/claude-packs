<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# py-open-with-with

`py-open-with-with`, a lesson check of the `python` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/python/checks/py-open-with-with.json)

A file opened without `with` stays open when anything raises.

The rule it holds: [python-errors-and-resources](../../rules/python/python-errors-and-resources.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
^\s*\w+\s*=\s*open\(|^(?!\s*with\b)[^#\n]*\b(?:json\.load\(\s*open\(|open\([^\n]*\)\s*\.\s*(?:read|readlines|write)\()
```

## Refused

```
f = open(path)
data = f.read()
rows = json.load(open(path))
```

## Passes

```
with open(path) as f:
    data = f.read()
```
