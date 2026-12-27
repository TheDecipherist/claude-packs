<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# test-compares-a-function-with-itself

`test-compares-a-function-with-itself`, a lesson check of the `sound-design` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/sound-design/checks/test-compares-a-function-with-itself.json)

A test that compares a function with itself passes by construction. Assert the printed value.

The rule it holds: [test-off-the-easy-point](../../rules/sound-design/test-off-the-easy-point.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``.

```
\b(?:EXPECT_(?:EQ|NEAR|DOUBLE_EQ|FLOAT_EQ)|ASSERT_(?:EQ|NEAR)|expectWithinAbsoluteError|expectEquals)\s*\(\s*([\w:.]+)\s*\([^()]*\)\s*,\s*\1\s*\(
```

## Refused

```
EXPECT_NEAR(cutoffHz(v), cutoffHz(v), 0.01);
```

## Passes

```
EXPECT_NEAR(cutoffHz(74), 987.8, 0.1);
```
