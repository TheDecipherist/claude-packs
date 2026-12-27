<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# hook-no-or-true

`hook-no-or-true`, a lesson check of the `hook-proof` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/hook-proof/checks/hook-no-or-true.json)

`|| true` turns any failure into a pass, a guard's included.

The rule it holds: [a-refusal-is-exit-2](../../rules/hook-proof/a-refusal-is-exit-2.md).

, leaving out `**/node_modules/**`, `**/*.test.*`.

## The pattern

Flags `m`.

```
\|\|\s*(?:true\b|exit 0\b|:(?=\s|"|$))
```

## Refused

```
node guard.mjs || true
```

## Passes

```
node guard.mjs
```
