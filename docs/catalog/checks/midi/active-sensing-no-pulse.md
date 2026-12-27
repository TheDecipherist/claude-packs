<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# active-sensing-no-pulse

`active-sensing-no-pulse`, a lesson check of the `midi` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/midi/checks/active-sensing-no-pulse.json)

Treating the whole real-time range as pulses reads active sensing as clock, and reports a nonsense tempo.

The rule it holds: [clock-is-a-pulse-stream](../../rules/midi/clock-is-a-pulse-stream.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags `i`.

```
>=\s*0x[fF]8\s*\)\s*\{?\s*(?:\+\+\s*\w+|\w*(?:pulse|clock|tick)\w*\s*(?:\+\+|\+=|\())
```

## Refused

```
if (b >= 0xF8) ++pulses;
```

## Passes

```
if (b == 0xF8) ++pulses;
```
