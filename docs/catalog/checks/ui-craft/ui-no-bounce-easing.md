<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-bounce-easing

`ui-no-bounce-easing`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-bounce-easing.json)

Bounce and elastic easing read dated. Real things decelerate smoothly.

The rule it holds: [motion-is-rare](../../rules/ui-craft/motion-is-rare.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
\banimate-bounce\b|cubic-bezier\([^)\n]*,\s*(?:1\.[1-9]|[2-9])\d*[^)\n]*\)
```

## Refused

```
transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
```

## Passes

```
transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
```
