<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# dsp-without-apvts

`dsp-without-apvts`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/dsp-without-apvts.json)

DSP blocks take a plain parameter struct so the same sources build into the plugin, the tests and the benchmark; they never reach into the parameter tree.

The rule it holds: [optimisations-are-null-tested](../../rules/audio-core/optimisations-are-null-tested.md).

## The pattern

Flags ``.

```
AudioProcessorValueTreeState|getRawParameterValue|\bapvts\b
```

## Refused

```
void Filter::prepare (juce::AudioProcessorValueTreeState& apvts) { cutoff = apvts.getRawParameterValue ("cutoff"); }
```

## Passes

```
void Filter::setParams (const FilterParams& p) noexcept { cutoff = p.cutoff; }
```
