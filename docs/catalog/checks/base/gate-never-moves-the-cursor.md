<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# gate-never-moves-the-cursor

`gate-never-moves-the-cursor`, a lesson check of the `base` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/base/checks/gate-never-moves-the-cursor.json)

A gate that warps the system cursor or posts an OS input event takes the user's mouse while they work. Deliver gestures as component events to the window's peer instead; bring the toolkit's own pointer to a part with a move event at the peer.

The rule it holds: [gates-never-move-the-cursor](../../rules/base/gates-never-move-the-cursor.md).

It reads `**/tests/**/*.cpp`, `**/tests/**/*.h`, `**/tests/**/*.hpp`, `**/tests/**/*.mm`, `**/test/**/*.cpp`, `**/test/**/*.h`, `**/tests/**/*.py`, `**/tests/**/*.mts`, `**/tests/**/*.mjs`, leaving out `**/third_party/**`, `**/build/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``.

```
\b(?:setMousePosition|setScreenPosition|CGWarpMouseCursorPosition|CGEventPost|CGDisplayMoveCursor|SetCursorPos|SendInput|mouse_event|XTestFakeMotionEvent|XTestFakeButtonEvent|XWarpPointer)\s*\(|\b(?:osascript|cliclick|xdotool)\b
```

## Refused

```
juce::Desktop::setMousePosition (target);
```

## Passes

```
editor.getPeer()->handleMouseEvent (juce::MouseInputSource::InputSourceType::mouse, at, {}, juce::MouseInputSource::defaultPressure, juce::MouseInputSource::defaultOrientation, juce::Time::currentTimeMillis());
```
