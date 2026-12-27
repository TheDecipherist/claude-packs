<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-trailing-ing

`no-trailing-ing`, a lesson check of the `writing` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/writing/checks/no-trailing-ing.json)

Fact, comma, then a participle that fake-analyzes. Cut everything after the comma; a real claim gets its own sentence with evidence.

The rule it holds: [no-stock-language](../../rules/writing/no-stock-language.md).

, leaving out `**/node_modules/**`, `**/CHANGELOG*`.

## The pattern

Flags `i`.

```
,\s+(?:highlighting|underscoring|showcasing|reflecting|ensuring|paving the way)\b
```

## Refused

```
It ships in one file, ensuring a smoother experience.
```

## Passes

```
It ships in one file.
```
