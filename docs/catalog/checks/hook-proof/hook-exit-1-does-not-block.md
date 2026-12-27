<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# hook-exit-1-does-not-block

`hook-exit-1-does-not-block`, a lesson check of the `hook-proof` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/hook-proof/checks/hook-exit-1-does-not-block.json)

Exit 1 is a non-blocking error: the call goes ahead. A refusal is exit 2. Mark a real non-refusal with a `not a refusal` comment on its line.

The rule it holds: [a-refusal-is-exit-2](../../rules/hook-proof/a-refusal-is-exit-2.md).

, leaving out `**/node_modules/**`, `**/*.test.*`.

## The pattern

Flags `m`.

```
^(?![^\n]*not a refusal)(?:\s*exit 1\b|[^\n]*\b(?:process|sys)\.exit\(1\))
```

## Refused

```
if grep -q "rm -rf" "$cmd"; then
  echo "BLOCKED" >&2
  exit 1
fi
```

## Passes

```
if grep -q "rm -rf" "$cmd"; then
  echo "BLOCKED" >&2
  exit 2
fi
test -f x || exit 1  # not a refusal: a usage error
```
