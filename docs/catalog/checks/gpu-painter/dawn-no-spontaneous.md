<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# dawn-no-spontaneous

`dawn-no-spontaneous`, a lesson check of the `gpu-painter` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/gpu-painter/checks/dawn-no-spontaneous.json)

AllowSpontaneous callbacks fire on any thread and re-entering the API from them is undefined; use AllowProcessEvents or WaitAnyOnly and pump events on the render thread.

The rule it holds: [dawn-device-and-render-thread](../../rules/gpu-painter/dawn-device-and-render-thread.md).

## The pattern

Flags ``.

```
CallbackMode::AllowSpontaneous|WGPUCallbackMode_AllowSpontaneous
```

## Refused

```
instance.RequestAdapter (&opts, wgpu::CallbackMode::AllowSpontaneous, onAdapter);
```

## Passes

```
instance.RequestAdapter (&opts, wgpu::CallbackMode::AllowProcessEvents, onAdapter);
```
