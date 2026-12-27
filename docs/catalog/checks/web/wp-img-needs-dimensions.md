<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# wp-img-needs-dimensions

`wp-img-needs-dimensions`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/wp-img-needs-dimensions.json)

An <img> without width and height reserves no box, so the layout shifts when it arrives (CLS). Give it intrinsic dimensions; the stylesheet keeps it fluid with max-width: 100%; height: auto.

The rule it holds: [web-performance](../../rules/web/web-performance.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.stories.*`.

## The pattern

Flags ``.

```
<img\b(?![^>]*\bwidth\s*=)[^>]*>
```

## Refused

```
<img src="/a.png" alt="a">
```

## Passes

```
<img src="/a.png" alt="a" width="320" height="200">
```
