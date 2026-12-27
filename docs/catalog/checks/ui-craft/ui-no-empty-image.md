<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-empty-image

`ui-no-empty-image`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-empty-image.json)

An image with no source ships as a broken box. No image is better.

The rule it holds: [pictures-do-a-job](../../rules/ui-craft/pictures-do-a-job.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
<img\b[^>]*\bsrc=["']{2}|<img\b(?![^>]*\bsrc\b)[^>]*>
```

## Refused

```
<img src="" alt="x" />
```

## Passes

```
<img src="/a.jpg" alt="The stool" width="320" height="200" />
```
