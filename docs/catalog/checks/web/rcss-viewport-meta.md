<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rcss-viewport-meta

`rcss-viewport-meta`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/rcss-viewport-meta.json)

Without the viewport meta the page renders at 980px and is zoomed out on every phone. Next's app router emits it; a hand-written document must.

The rule it holds: [styles-live-in-stylesheets](../../rules/web/styles-live-in-stylesheets.md).

It reads `**/index.html`, `**/_document.tsx`, `**/root.tsx`, `**/app.html`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags ``, mode `needs`.

```
<html\b
```

## Refused

```
<html lang="en"><head><title>x</title></head></html>
```

## Passes

```
<html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head></html>
```
