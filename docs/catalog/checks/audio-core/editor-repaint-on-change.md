<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# editor-repaint-on-change

`editor-repaint-on-change`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/editor-repaint-on-change.json)

This timer repaints whether or not anything changed: every tick redraws the component, and a page of them redraws everything many times a second while nothing moves. Read the value, compare it with what is shown, and repaint only when it moved (better, pace what moves with juce::VBlankAttachment).

The rule it holds: [editor-paints-what-changed](../../rules/audio-core/editor-paints-what-changed.md).

It reads `**/*.cpp`, `**/*.h`, `**/*.hpp`, leaving out `**/third_party/**`, `**/build/**`, `**/_deps/**`, `**/JUCE/**`.

## The pattern

Flags ``.

```
\btimerCallback\s*\(\s*\)\s*(?:override\s*)?\{(?:[^{}]*?;)?\s*(?:\w+\s*(?:->|\.)\s*)?repaint\s*\(\s*\)\s*;
```

## Refused

```
void FlowCanvas::timerCallback()
{
    if (! isShowing())
        return;
    frame = live.read();
    repaint();
}
```

## Passes

```
void FlowCanvas::timerCallback()
{
    const auto now = live.read();
    if (now != frame)
    {
        frame = now;
        repaint();
    }
}
```
