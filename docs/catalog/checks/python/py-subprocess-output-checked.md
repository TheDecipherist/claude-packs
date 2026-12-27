<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# py-subprocess-output-checked

`py-subprocess-output-checked`, a lesson check of the `python` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/python/checks/py-subprocess-output-checked.json)

Reading .stdout straight off subprocess.run loses the return code, so a failed tool looks like an empty result and a gate goes green. A tool's failure and nothing to report must never give the same output.

The rule it holds: [python-errors-and-resources](../../rules/python/python-errors-and-resources.md).

, leaving out `**/node_modules/**`, `**/.venv/**`, `**/venv/**`.

## The pattern

Flags `m`.

```
^[^#\n]*\bsubprocess\.run\((?![^\n]*\bcheck\s*=\s*True)[^\n]*\)\s*\.\s*(?:stdout|stderr)\b
```

## Refused

```
names = subprocess.run(["git", "diff"], capture_output=True, text=True).stdout.split()
```

## Passes

```
names = subprocess.run(["git", "diff"], capture_output=True, text=True, check=True).stdout.split()
r = subprocess.run(cmd)
if r.returncode:
    fail()
```
