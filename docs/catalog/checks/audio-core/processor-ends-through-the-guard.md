<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# processor-ends-through-the-guard

`processor-ends-through-the-guard`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/processor-ends-through-the-guard.json)

This processor defines processBlock and names no output guard. A runaway filter, a NaN or a stuck loop then reaches the speakers: the limiter shapes a loud signal but does not stop one, and the NaN guard sees only filter state. End processBlock with the guard stage (guard.process (left, right, n)) after the limiter and every effect, or say where it lives with a comment `output-guard: in <file>`. That the guard is the LAST stage is held by the guard proof (planted NaN after the limiter), not by this pattern.

The rule it holds: [output-guard-last-stage](../../rules/audio-core/output-guard-last-stage.md).

It reads `**/*Processor.cpp`, leaving out `**/third_party/**`, `**/build/**`, `**/_deps/**`, `**/JUCE/**`, `**/tests/**`, `**/test/**`.

## The pattern

Flags ``, mode `needs`.

```
\w+\s*::\s*processBlock\s*\(
```

## Refused

```
void SynthProcessor::processBlock (juce::AudioBuffer<float>& buffer, juce::MidiBuffer& midi)
{
    engine.render (buffer, midi);
    limiter.process (buffer);
}
```

## Passes

```
void SynthProcessor::processBlock (juce::AudioBuffer<float>& buffer, juce::MidiBuffer& midi)
{
    engine.render (buffer, midi);
    limiter.process (buffer);
    outputGuard.process (buffer.getWritePointer (0), buffer.getWritePointer (1), buffer.getNumSamples());
}
```
