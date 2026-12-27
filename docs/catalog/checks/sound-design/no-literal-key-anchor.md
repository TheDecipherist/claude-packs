<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-literal-key-anchor

`no-literal-key-anchor`, a lesson check of the `sound-design` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/sound-design/checks/no-literal-key-anchor.json)

A hard-coded key anchor is zero exactly where everyone auditions, so a wrong law passes by ear. Name it, with its source.

The rule it holds: [test-off-the-easy-point](../../rules/sound-design/test-off-the-easy-point.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`, `**/tests/**`, `**/test/**`, `**/probes/**`, `**/gates/**`, `**/*_test.*`, `**/*.test.*`.

## The pattern

Flags `i`.

```
(?:cut|filter|key)\w*[^;\n]*\(\s*\w*note\w*\s*-\s*60(?:\.0*f?)?\s*\)
```

## Refused

```
cut += kt * (note - 60) / 12.0;
```

## Passes

```
cut += kt * (note - kKeyAnchor) / 12.0;
```
