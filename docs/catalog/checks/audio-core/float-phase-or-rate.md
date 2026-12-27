<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# float-phase-or-rate

`float-phase-or-rate`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/float-phase-or-rate.json)

Sample rate, phase and phase increment must be double (drift over long notes, tempo-synced clocks). A bit-exact reproduction keeps the firmware's single-precision words: a project of kind reproduction is left out, and a line may say `// sh-exact: <the firmware word it copies>`.

The rule it holds: [double-where-precision-matters](../../rules/audio-core/double-where-precision-matters.md).

## The pattern

Flags ``.

```
\bfloat\s+(\w+\s*,\s*)*(sampleRate|sr|fs|phase\w*|phaseInc\w*)\b
```

## Refused

```
struct Osc { float phase = 0.0f; float sampleRate = 48000.0f; };
```

## Passes

```
struct Osc { double phase = 0.0; double sampleRate = 48000.0; float level = 1.0f; };
```
