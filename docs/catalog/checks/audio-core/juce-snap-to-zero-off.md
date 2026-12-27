<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# juce-snap-to-zero-off

`juce-snap-to-zero-off`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/juce-snap-to-zero-off.json)

juce::dsp filters/oversampler only snap tiny values to zero on Intel builds (JUCE_SNAP_TO_ZERO is a no-op on Arm), so output depends on block size on x86 but not on Apple Silicon. With ScopedNoDenormals in place, define JUCE_DSP_ENABLE_SNAP_TO_ZERO=0 so every platform behaves the same.

The rule it holds: [scoped-no-denormals](../../rules/audio-core/scoped-no-denormals.md).

It reads `CMakeLists.txt`.

## The pattern

Flags ``, mode `require`.

```
JUCE_DSP_ENABLE_SNAP_TO_ZERO=0
```

## Refused

```
target_compile_definitions(Synth PUBLIC JUCE_WEB_BROWSER=0)
```

## Passes

```
target_compile_definitions(Synth PUBLIC JUCE_WEB_BROWSER=0 JUCE_DSP_ENABLE_SNAP_TO_ZERO=0)
```
