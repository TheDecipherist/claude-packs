<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-hash-in-the-signal

`no-hash-in-the-signal`, a lesson check of the `sound-design` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/sound-design/checks/no-hash-in-the-signal.json)

A hash in the signal path invents a difference the machine does not have, and hides a missing law.

The rule it holds: [neutral-is-exact](../../rules/sound-design/neutral-is-exact.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`, `**/tests/**`, `**/test/**`, `**/probes/**`, `**/gates/**`, `**/*_test.*`, `**/*.test.*`.

## The pattern

Flags `i`.

```
(?:cut|res|gain|level|filter)\w*\s*[*+]?=[^;\n]*\bhash\w*\s*\(
```

## Refused

```
cutoff *= 0.7f + 0.6f * hash01 (id);
```

## Passes

```
cutoff *= zone.trim;
```
