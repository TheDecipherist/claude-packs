<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-animate-layout

`ui-no-animate-layout`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-animate-layout.json)

Animating width, height, top, left, margin or padding forces layout on every frame. Use transform and opacity.

The rule it holds: [motion-is-rare](../../rules/ui-craft/motion-is-rare.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
transition(?:-property)?:[^;\n]*\b(?:width|height|top|left|margin|padding)\b
```

## Refused

```
.bar { transition: width 0.3s; }
```

## Passes

```
.bar { transition: transform 0.3s; }
```
