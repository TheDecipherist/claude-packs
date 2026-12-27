<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# clock-not-at-sample-zero

`clock-not-at-sample-zero`, a lesson check of the `midi` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/midi/checks/clock-not-at-sample-zero.json)

A clock byte placed at sample zero jitters by a whole block.

The rule it holds: [measure-the-clock-in-audio](../../rules/midi/measure-the-clock-in-audio.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``.

```
midiClock\s*\(\s*\)\s*,\s*0\s*\)
```

## Refused

```
buffer.addEvent (MidiMessage::midiClock(), 0);
```

## Passes

```
buffer.addEvent (MidiMessage::midiClock(), pulseSample);
```
