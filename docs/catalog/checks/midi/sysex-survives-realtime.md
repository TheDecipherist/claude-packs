<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sysex-survives-realtime

`sysex-survives-realtime`, a lesson check of the `midi` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/midi/checks/sysex-survives-realtime.json)

A clock byte can land inside a SysEx dump. A parser that assumes F0 to F7 runs clean corrupts it.

The rule it holds: [clock-is-a-pulse-stream](../../rules/midi/clock-is-a-pulse-stream.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``, mode `needs`.

```
while\s*\([^)\n]*!=\s*0x[fF]7\s*\)
```

## Refused

```
while (*p != 0xF7) out.push_back (*p++);
```

## Passes

```
while (*p != 0xF7) { if (*p >= 0xF8) { rt (*p++); continue; } out.push_back (*p++); }
```
