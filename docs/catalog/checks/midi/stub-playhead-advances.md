<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# stub-playhead-advances

`stub-playhead-advances`, a lesson check of the `midi` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/midi/checks/stub-playhead-advances.json)

A frozen position pins the clock: invisible to a delay, and it reads as broken modulation.

The rule it holds: [measure-the-clock-in-audio](../../rules/midi/measure-the-clock-in-audio.md).

It reads `**/tests/**/*.cpp`, `**/test/**/*.cpp`, `**/probes/**/*.cpp`, `**/*_test.cpp`, `**/*Test.cpp`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``, mode `needs`.

```
(?:ppqPosition\s*=|setPpqPosition\s*\()\s*[\d.]+
```

## Refused

```
info.ppqPosition = 0.0;
```

## Passes

```
info.ppqPosition = 0.0;
ppq += beatsPerBlock;
```
