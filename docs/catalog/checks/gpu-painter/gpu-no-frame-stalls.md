<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# gpu-no-frame-stalls

`gpu-no-frame-stalls`, a lesson check of the `gpu-painter` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/gpu-painter/checks/gpu-no-frame-stalls.json)

Blocking waits, sleeps, timer pacing, the message-thread lock or GPU readbacks on the frame path stall the render thread. Pace from the display link; read back only in tests.

The rule it holds: [gpu-render-lifecycle](../../rules/gpu-painter/gpu-render-lifecycle.md).

## The pattern

Flags ``.

```
waitUntilCompleted|waitUntilScheduled|Thread::sleep|std::this_thread::sleep|startTimerHz\s*\(|MessageManagerLock|\.\s*MapAsync\s*\(|wgpuBufferMapAsync\s*\(
```

## Refused

```
void RenderThread::frame() { juce::Thread::sleep (1); buffer.MapAsync (wgpu::MapMode::Read, 0, n, cb); }
```

## Passes

```
void RenderThread::frame() { encodePasses(); surface.Present(); }
```
