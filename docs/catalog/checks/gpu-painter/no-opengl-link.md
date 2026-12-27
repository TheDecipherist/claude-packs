<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-opengl-link

`no-opengl-link`, a lesson check of the `gpu-painter` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/gpu-painter/checks/no-opengl-link.json)

No target of a Dawn-painted app links JUCE's OpenGL module or the OpenGL framework (no-opengl.json holds the sources; work order F, F7.6).

The rule it holds: [gpu-frame-work](../../rules/gpu-painter/gpu-frame-work.md).

## The pattern

Flags ``.

```
juce_opengl|-framework\s+OpenGL\b|OpenGL\.framework|find_package\s*\(\s*OpenGL\b|OpenGL::
```

## Refused

```
target_link_libraries (app_juce INTERFACE "-framework OpenGL" juce::juce_opengl)
```

## Passes

```
target_link_libraries (app_juce INTERFACE "-framework QuartzCore")
```
