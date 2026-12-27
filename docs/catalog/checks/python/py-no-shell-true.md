<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# py-no-shell-true

`py-no-shell-true`, a lesson check of the `python` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/python/checks/py-no-shell-true.json)

shell=True hands a string to a shell, so any value in it can run a command. Pass a list of arguments.

The rule it holds: [python-errors-and-resources](../../rules/python/python-errors-and-resources.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
\bsubprocess\.\w+\([^)\n]*\bshell\s*=\s*True
```

## Refused

```
subprocess.run(f"ls {path}", shell=True)
```

## Passes

```
subprocess.run(["ls", path], check=True)
```
