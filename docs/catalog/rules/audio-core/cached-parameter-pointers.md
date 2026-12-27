<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Parameter pointers are looked up once, never per block

`cached-parameter-pointers`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/cached-parameter-pointers.md)

Always do:
- In the processor constructor, cache `std::atomic<float>*` from `apvts.getRawParameterValue(id)` (or the typed `AudioParameterFloat*` etc.), and `jassert` that each one is non-null.
- In audio code, read with `->load()` once per block, then smooth (see smooth-continuous-parameters).

Never do:
- Call `getRawParameterValue()`, `getParameter()` or any lookup by string ID inside `processBlock` or anything it calls. Those are string compares and map lookups, every block, on the audio thread.

```cpp
// constructor
cutoff = apvts.getRawParameterValue (ids::cutoff.getParamID());
jassert (cutoff != nullptr);

// processBlock
const auto target = cutoff->load();
```

## Check
The realtime-guard hook flags `getRawParameterValue(` and `getParameter(` inside audio-thread bodies.
