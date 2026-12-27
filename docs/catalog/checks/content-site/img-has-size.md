<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# img-has-size

`img-has-size`, a lesson check of the `content-site` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/content-site/checks/img-has-size.json)

An image with no size makes the page jump as it loads.

The rule it holds: [media-is-sized](../../rules/content-site/media-is-sized.md).

It reads `**/*.html`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/admin*/**`, `**/*template*`, `**/partials/**`, `**/_*/**`.

## The pattern

Flags ``.

```
<img\b(?![^>]*\bwidth=)[^>]*>
```

## Refused

```
<img src="/a.webp" alt="A">
```

## Passes

```
<img src="/a.webp" alt="A" width="800" height="600">
```
