<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# hook-refusal-on-stderr

`hook-refusal-on-stderr`, a lesson check of the `hook-proof` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/hook-proof/checks/hook-refusal-on-stderr.json)

On exit 2 only stderr reaches Claude: a reason echoed to stdout is lost, and the refusal reads as nothing.

The rule it holds: [a-refusal-is-exit-2](../../rules/hook-proof/a-refusal-is-exit-2.md).

, leaving out `**/node_modules/**`, `**/*.test.*`.

## The pattern

Flags `m`.

```
^\s*echo\b(?![^\n]*>&2)[^\n]*\b(?:BLOCKED|REFUSED|refused|denied)\b
```

## Refused

```
echo "BLOCKED: no force push"
exit 2
```

## Passes

```
echo "BLOCKED: no force push" >&2
exit 2
```
