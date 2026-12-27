<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# dawn-backends-and-validation

`dawn-backends-and-validation`, a lesson check of the `gpu-painter` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/gpu-painter/checks/dawn-backends-and-validation.json)

Only Metal (macOS) and D3D12 (Windows) ship; extra Dawn backends add size and attack surface. skip_validation removes Dawn's safety net and is never used.

The rule it holds: [dawn-build-and-shaders](../../rules/gpu-painter/dawn-build-and-shaders.md).

## The pattern

Flags ``.

```
DAWN_(ENABLE_(VULKAN|D3D11|NULL|DESKTOP_GL|OPENGLES)|BUILD_PROTOBUF)["']?\s+(ON|TRUE|1)\b|skip_validation
```

## Refused

```
set(DAWN_ENABLE_VULKAN ON CACHE BOOL "" FORCE)
```

## Passes

```
set(DAWN_ENABLE_VULKAN OFF CACHE BOOL "" FORCE)
```
