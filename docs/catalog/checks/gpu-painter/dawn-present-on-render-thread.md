<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# dawn-present-on-render-thread

`dawn-present-on-render-thread`, a lesson check of the `gpu-painter` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/gpu-painter/checks/dawn-present-on-render-thread.json)

Getting the surface texture and presenting must happen only on the render thread (Fifo present blocks; encoders are not thread-safe). Keep those calls in the render-thread files.

The rule it holds: [dawn-device-and-render-thread](../../rules/gpu-painter/dawn-device-and-render-thread.md).

, leaving out `@render_thread`.

## The pattern

Flags ``.

```
\bwgpuSurface(Present|GetCurrentTexture)\s*\(|\.\s*(Present|GetCurrentTexture)\s*\(
```

## Refused

```
void Editor::paint (juce::Graphics&) { surface.GetCurrentTexture (&tex); surface.Present(); }
```

## Passes

```
void Editor::paint (juce::Graphics&) { renderThread.requestFrame(); }
```
