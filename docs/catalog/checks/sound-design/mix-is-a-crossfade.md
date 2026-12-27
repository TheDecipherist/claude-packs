<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# mix-is-a-crossfade

`mix-is-a-crossfade`, a lesson check of the `sound-design` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/sound-design/checks/mix-is-a-crossfade.json)

A mix that scales only the wet path is silent at 0%. It is a crossfade.

The rule it holds: [neutral-is-exact](../../rules/sound-design/neutral-is-exact.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`, `**/tests/**`, `**/test/**`, `**/probes/**`, `**/gates/**`, `**/*_test.*`, `**/*.test.*`.

## The pattern

Flags `i`.

```
=\s*\w*wet\w*\s*\*\s*\w*mix\w*\s*;
```

## Refused

```
out = wet * mix;
```

## Passes

```
out = dry * c + wet * s;
```
