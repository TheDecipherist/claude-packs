<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# py-yaml-safe-load

`py-yaml-safe-load`, a lesson check of the `python` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/python/checks/py-yaml-safe-load.json)

yaml.load can build arbitrary objects from the text it reads.

The rule it holds: [python-errors-and-resources](../../rules/python/python-errors-and-resources.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
\byaml\.load\((?![^)\n]*Loader\s*=\s*yaml\.SafeLoader)
```

## Refused

```
data = yaml.load(text)
```

## Passes

```
data = yaml.safe_load(text)
```
