<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-copula-dodging

`no-copula-dodging`, a lesson check of the `writing` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/writing/checks/no-copula-dodging.json)

"serves as", "stands as", "functions as" and "boasts" are is and has in a costume.

The rule it holds: [no-stock-language](../../rules/writing/no-stock-language.md).

, leaving out `**/node_modules/**`, `**/CHANGELOG*`.

## The pattern

Flags `i`.

```
\b(?:serves as|stands as|functions as|boasts)\b
```

## Refused

```
The file serves as the entry point.
```

## Passes

```
The file is the entry point.
```
