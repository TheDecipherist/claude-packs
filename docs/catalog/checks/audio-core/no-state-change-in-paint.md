<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-state-change-in-paint

`no-state-change-in-paint`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/no-state-change-in-paint.json)

A paint draws and never changes state. A look applied inside a parent's paint (setAlpha, setVisible, setEnabled, setBounds, setColour on a component, adding or removing a child, a resized call) only happens when that paint runs, and an editor that repaints only what changed does not run it when a switch flips: the switch redraws, its card does not, and the children it governs keep their old look until something else repaints the card (a hover). Apply the state where it happens, in one function that names every component it governs and repaints exactly those.

The rule it holds: [editor-paints-what-changed](../../rules/audio-core/editor-paints-what-changed.md).

It reads `**/*.cpp`, `**/*.h`, `**/*.hpp`, leaving out `**/third_party/**`, `**/build/**`, `**/_deps/**`, `**/JUCE/**`.

## The pattern

Flags `m`.

```
^([ \t]*)void\s+(?:\w+::)?paint(?:OverChildren)?\s*\(\s*(?:juce::)?Graphics\s*&[^)]*\)\s*(?:const\s*)?(?:override\s*)?\{[ \t]*\n(?:(?!\n\1\})[\s\S])*?(?:\b(?:setAlpha|setVisible|setEnabled|setBounds|setBoundsRelative|setBoundsInset|setSize|setTopLeftPosition|setTooltip|setInterceptsMouseClicks|addAndMakeVisible|addChildComponent|removeChildComponent|resized)|(?<!\bg\s*\.\s*)\bsetColour)\s*\(
```

## Refused

```
void EffectUnitCard::paint (juce::Graphics& g)
{
    g.fillAll (juce::Colours::black);
    for (auto* each : built)
        each->setAlpha (lit ? 1.0f : dimmed);
}
```

## Passes

```
void EffectUnitCard::paint (juce::Graphics& g)
{
    g.setColour (juce::Colours::white);
    g.fillAll (juce::Colours::black);
}

void EffectUnitCard::setLit (bool on)
{
    lit = on;
    for (auto* each : built)
    {
        each->setAlpha (on ? 1.0f : dimmed);
        each->repaint();
    }
}
```
