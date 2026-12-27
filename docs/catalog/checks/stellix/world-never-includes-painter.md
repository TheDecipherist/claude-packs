<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# world-never-includes-painter

`world-never-includes-painter`, a lesson check of the `stellix` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/stellix/checks/world-never-includes-painter.json)

Stellix 8: the world is coordinates, not graphics. The audio side includes nothing from the painter or any GPU API; it publishes a plain-data snapshot and nothing else.

The rule it holds: [stellix-world-snapshot](../../rules/stellix/stellix-world-snapshot.md).

## The pattern

Flags ``.

```
#\s*(include|import)\s*[<"][^>"]*(painter|Painter|gpu/|render/|Renderer|juce_opengl|OpenGL|Metal/|MetalKit|QuartzCore|bgfx|webgpu)[^>"]*[>"]
```

## Refused

```
#include "../painter/PlanetMesh.h"
```

## Passes

```
#include "WorldSnapshot.h"
```
