<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# midi-realtime-first

`midi-realtime-first`, a lesson check of the `midi` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/midi/checks/midi-realtime-first.json)

A receive path that masks the channel before testing for real-time bytes eats every clock byte.

The rule it holds: [clock-is-a-pulse-stream](../../rules/midi/clock-is-a-pulse-stream.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``, mode `needs`.

```
\b\w+\s*&\s*0x[fF]0\b
```

## Refused

```
int k = b & 0xF0;
```

## Passes

```
if (b >= 0xF8) { rt (b); return; } int k = b & 0xF0;
```
