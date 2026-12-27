<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sysex-length-literal

`sysex-length-literal`, a lesson check of the `midi` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/midi/checks/sysex-length-literal.json)

A record's length belongs to its type. 67 presets were really 625 behind a fixed length.

The rule it holds: [sysex-is-a-record](../../rules/midi/sysex-is-a-record.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``.

```
\bgetSysExDataSize\s*\(\s*\)\s*[!=]=\s*\d+
```

## Refused

```
if (m.getSysExDataSize() != 268) return;
```

## Passes

```
if (m.getSysExDataSize() != lengthOf (type)) return;
```
