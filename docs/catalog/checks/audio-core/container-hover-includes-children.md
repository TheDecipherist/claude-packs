<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# container-hover-includes-children

`container-hover-includes-children`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/container-hover-includes-children.json)

JUCE sends a component a mouseExit when the pointer moves onto one of its children, so a hover flag driven by the container's own mouseEnter/mouseExit clears whenever the pointer is over a slider, knob or button inside it, and whatever the hover governs (a preview, a highlight) vanishes. Hover on a container means the pointer is over the container or any child: read isMouseOver (true), or listen to the children with addMouseListener (this, true), decide it in one place, and repaint what it governs when it changes.

The rule it holds: [editor-paints-what-changed](../../rules/audio-core/editor-paints-what-changed.md).

It reads `**/*.cpp`, `**/*.h`, `**/*.hpp`, leaving out `**/third_party/**`, `**/build/**`, `**/_deps/**`, `**/JUCE/**`.

## The pattern

Flags ``.

```
\bvoid\s+(?:\w+::)?(?<=\baddAndMakeVisible\s*\([\s\S]*)(?<!isMouseOver\s*\(\s*true[\s\S]*)(?<!addMouseListener\s*\([^)]*,\s*true[\s\S]*)(?![\s\S]*isMouseOver\s*\(\s*true)(?![\s\S]*addMouseListener\s*\([^)]*,\s*true)mouseExit\s*\([^)]*\)\s*(?:override\s*)?\{[^{}]*?\b\w*(?:[hH]over|[hH]ot|[oO]ver)\w*\s*(?:=|\()
```

## Refused

```
RouteRow::RouteRow()
{
    addAndMakeVisible (amount);
}

void RouteRow::mouseEnter (const juce::MouseEvent&)
{
    hovered = true;
}

void RouteRow::mouseExit (const juce::MouseEvent&)
{
    hovered = false;
    previewOff();
}
```

## Passes

```
RouteRow::RouteRow()
{
    addAndMakeVisible (amount);
    addMouseListener (this, true);
}

void RouteRow::mouseExit (const juce::MouseEvent&)
{
    hovered = isMouseOver (true);
    previewOff();
}
```
