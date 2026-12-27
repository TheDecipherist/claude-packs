<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-vague-attribution

`no-vague-attribution`, a lesson check of the `writing` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/writing/checks/no-vague-attribution.json)

Name the source or drop the claim. Honest personal doubt beats borrowed authority.

The rule it holds: [no-stock-language](../../rules/writing/no-stock-language.md).

, leaving out `**/node_modules/**`, `**/CHANGELOG*`.

## The pattern

Flags `i`.

```
\b(?:experts say|studies (?:have )?show(?:n)?|research suggests|it is widely regarded)\b
```

## Refused

```
Studies have shown it helps.
```

## Passes

```
I haven't seen good numbers on it.
```
