<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# denormals-not-in-prepare

`denormals-not-in-prepare`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/denormals-not-in-prepare.json)

disableDenormalisedNumberSupport() only affects the calling thread; prepareToPlay may run on another thread. Use juce::ScopedNoDenormals at the top of processBlock.

The rule it holds: [scoped-no-denormals](../../rules/audio-core/scoped-no-denormals.md).

## The pattern

Flags ``.

```
disableDenormalisedNumberSupport\s*\(
```

## Refused

```
void P::prepareToPlay (double sr, int n) { juce::FloatVectorOperations::disableDenormalisedNumberSupport(); }
```

## Passes

```
void P::processBlock (B& b, M& m) { juce::ScopedNoDenormals noDenormals; }
```
