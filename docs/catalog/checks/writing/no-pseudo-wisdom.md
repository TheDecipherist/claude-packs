<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-pseudo-wisdom

`no-pseudo-wisdom`, a lesson check of the `writing` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/writing/checks/no-pseudo-wisdom.json)

Unfalsifiable, safe, empty. Delete it, or give the specific version.

The rule it holds: [no-stock-language](../../rules/writing/no-stock-language.md).

, leaving out `**/node_modules/**`, `**/CHANGELOG*`.

## The pattern

Flags `i`.

```
\b(?:the key is finding|the right balance|one-size-fits-all|context is everything)\b
```

## Refused

```
The key is finding the right balance.
```

## Passes

```
Under 50 users, use the free tier.
```
