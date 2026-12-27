<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# py-requests-timeout

`py-requests-timeout`, a lesson check of the `python` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/python/checks/py-requests-timeout.json)

requests waits forever by default: one slow server hangs the program.

The rule it holds: [python-errors-and-resources](../../rules/python/python-errors-and-resources.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
\brequests\.(?:get|post|put|patch|delete|head)\((?![^)\n]*\btimeout\s*=)
```

## Refused

```
r = requests.get(url)
```

## Passes

```
r = requests.get(url, timeout=10)
```
