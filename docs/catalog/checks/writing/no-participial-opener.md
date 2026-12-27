<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-participial-opener

`no-participial-opener`, a lesson check of the `writing` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/writing/checks/no-participial-opener.json)

Instruction-tuned models open sentences this way at 2-5x the human rate (PNAS 2025). Start with the subject.

The rule it holds: [no-stock-language](../../rules/writing/no-stock-language.md).

, leaving out `**/node_modules/**`, `**/CHANGELOG*`.

## The pattern

Flags `m`.

```
(?:^|[.!?]\s+)(?:Leveraging|Building on|Drawing from|Harnessing)\b
```

## Refused

```
Leveraging the cache, it runs fast.
```

## Passes

```
It runs fast from the cache.
```
