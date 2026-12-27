<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-dramatic-colon

`no-dramatic-colon`, a lesson check of the `writing` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/writing/checks/no-dramatic-colon.json)

Dramatic colon setups are measured at literal zero in human text. Write a normal sentence.

The rule it holds: [no-stock-language](../../rules/writing/no-stock-language.md).

, leaving out `**/node_modules/**`, `**/CHANGELOG*`.

## The pattern

Flags `m`.

```
(?:^|[.!?]\s+)The (?:reality|truth|catch|kicker|twist|lesson|takeaway|problem|result):\s
```

## Refused

```
The reality: nobody cares.
```

## Passes

```
Nobody cares.
The result of the run: `ok`.
```
