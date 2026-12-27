<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sysex-not-on-audio

`sysex-not-on-audio`, a lesson check of the `midi` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/midi/checks/sysex-not-on-audio.json)

Decoding a dump on the audio thread blocks it. Hand the message off.

The rule it holds: [sysex-is-a-record](../../rules/midi/sysex-is-a-record.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags `i`.

```
(?:parse|load|decode|apply)\w*\s*\([^;\n]*getSysExData
```

## Refused

```
loadPatch (m.getSysExData(), n);
```

## Passes

```
sysexInbox.push (m);
```
