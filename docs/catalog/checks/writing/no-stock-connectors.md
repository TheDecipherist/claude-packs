<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-stock-connectors

`no-stock-connectors`, a lesson check of the `writing` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/writing/checks/no-stock-connectors.json)

Stock connectors measured at zero in human text. Delete them and say the thing.

The rule it holds: [no-stock-language](../../rules/writing/no-stock-language.md).

, leaving out `**/node_modules/**`, `**/CHANGELOG*`.

## The pattern

Flags `i`.

```
\b(?:here's the thing|that said,|so here's what happened)
```

## Refused

```
Here's the thing: it was slow.
```

## Passes

```
It was slow.
```
