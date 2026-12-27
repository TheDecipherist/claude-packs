<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# editor-teardown-order

`editor-teardown-order`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/editor-teardown-order.json)

This editor's destructor takes away the timer or the look-and-feel while a parameter attachment is still connected, and resets the attachment after. Until that reset, the host can move the parameter (automation runs while the editor closes), and the attachment updates a control whose look-and-feel or timer is already gone. Reset the attachments first, as the first lines of the destructor, then stopTimer() and setLookAndFeel (nullptr).

The rule it holds: [editor-destruction-order](../../rules/audio-core/editor-destruction-order.md).

It reads `**/*Editor.cpp`, `**/*Editor.h`, leaving out `**/third_party/**`, `**/build/**`, `**/_deps/**`, `**/JUCE/**`.

## The pattern

Flags ``.

```
~\w*Editor\s*\(\s*\)\s*(?:override\s*)?(?:noexcept\s*)?\{(?:[^{}]|\{[^{}]*\})*?\b(?:setLookAndFeel\s*\(\s*nullptr\s*\)|stopTimer\s*\(\s*\))(?:[^{}]|\{[^{}]*\})*?\b\w*[Aa]ttach\w*\s*(?:(?:\.|->)\s*(?:reset|clear)\s*\(|=\s*nullptr)
```

## Refused

```
SynthEditor::~SynthEditor()
{
    stopTimer();
    setLookAndFeel (nullptr);
    cutoffAttachment.reset();
}
```

## Passes

```
SynthEditor::~SynthEditor()
{
    cutoffAttachment.reset();
    attachments.clear();
    stopTimer();
    setLookAndFeel (nullptr);
}
```
