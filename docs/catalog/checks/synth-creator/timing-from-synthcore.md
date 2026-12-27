<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# timing-from-synthcore

`timing-from-synthcore`, a lesson check of the `synth-creator` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/synth-creator/checks/timing-from-synthcore.json)

Tempo, MIDI clock and transport are written once, in synthcore. A unit that reads the play head or counts clock bytes itself is a second clock, and two clocks drift. Go through core::CoreHost.

The rule it holds: [timing-from-synthcore](../../rules/synth-creator/timing-from-synthcore.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/tests/**`, `**/test/**`, `**/probes/**`, `**/build/**`, `**/_deps/**`, `**/JUCE/**`.

## The pattern

Flags ``.

```
\bgetPlayHead\s*\(\s*\)\s*(?:->|\.)|\bisMidiClock\s*\(
```

## Refused

```
const auto pos = getPlayHead()->getPosition();
```

## Passes

```
host.readTransport (getPlayHead(), midi, n);
```
