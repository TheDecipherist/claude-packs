<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-rom-table-literal

`no-rom-table-literal`, a lesson check of the `reverse-engineering` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/reverse-engineering/checks/no-rom-table-literal.json)

A long numeric table in source is usually bytes lifted from a ROM. Regenerate it from its formula, with a tolerance test.

The rule it holds: [firmware-stays-out](../../rules/reverse-engineering/firmware-stays-out.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`, `**/generated/**`, `**/*.generated.*`, `**/*_data.*`, `**/*Data.*`, `**/*Tables.*`, `**/*Table.*`.

## The pattern

Flags ``.

```
\{\s*(?:-?(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?)[uUlLfF]*\s*,\s*){31,}
```

## Refused

```
const uint8_t curve[] = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39};
```

## Passes

```
const int steps[] = {1, 2, 4, 8};
```
