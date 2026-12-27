<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-zoom-lock

`ui-no-zoom-lock`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-zoom-lock.json)

Disabling zoom locks out people who need it (WCAG 1.4.4).

The rule it holds: [touch-and-small-screens](../../rules/ui-craft/touch-and-small-screens.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
user-scalable\s*=\s*(?:no|0)|maximum-scale\s*=\s*1(?:\.0)?\b
```

## Refused

```
<meta name="viewport" content="width=device-width, user-scalable=no">
```

## Passes

```
<meta name="viewport" content="width=device-width, initial-scale=1">
```
