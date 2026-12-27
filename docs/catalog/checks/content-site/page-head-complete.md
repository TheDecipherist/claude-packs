<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# page-head-complete

`page-head-complete`, a lesson check of the `content-site` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/content-site/checks/page-head-complete.json)

A page with no canonical, description or social image is found less, and shared badly.

The rule it holds: [page-head-is-complete](../../rules/content-site/page-head-is-complete.md).

It reads `**/*.html`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/admin*/**`, `**/*template*`, `**/partials/**`, `**/_*/**`.

## The pattern

Flags ``, mode `needs`.

```
<html\b
```

## Refused

```
<html lang="en"><head><title>A</title></head></html>
```

## Passes

```
<html lang="en"><head><title>A</title><meta name="description" content="x"><link rel="canonical" href="/a"><meta property="og:image" content="/a.png"></head></html>
```
