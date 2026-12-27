<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# a11y-no-positive-tabindex

`a11y-no-positive-tabindex`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/a11y-no-positive-tabindex.json)

tabindex above 0 hijacks the tab order for the whole page. Use 0 to make something focusable, -1 to make it programmatically focusable, and DOM order for the rest.

The rule it holds: [accessibility](../../rules/web/accessibility.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.stories.*`.

## The pattern

Flags ``.

```
\btab[Ii]ndex\s*=\s*[\"'{]?\s*[1-9]
```

## Refused

```
<div tabIndex={1}>
```

## Passes

```
<button tabIndex={0}>
```
