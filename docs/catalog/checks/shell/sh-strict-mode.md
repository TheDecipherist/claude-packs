<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sh-strict-mode

`sh-strict-mode`, a lesson check of the `shell` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell/checks/sh-strict-mode.json)

Without strict mode a failed step is ignored and the script carries on with bad state. A file only sourced is left out.

The rule it holds: [shell-strict-and-quoted](../../rules/shell/shell-strict-and-quoted.md).

, leaving out `**/node_modules/**`.

## The pattern

Flags `m`, mode `needs`.

```
^#![^\n]*\b(?:ba|z|da)?sh\b
```

## Refused

```
#!/usr/bin/env bash
set -u
echo done
```

## Passes

```
#!/usr/bin/env bash
set -euo pipefail
echo done
```
