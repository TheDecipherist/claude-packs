<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# css-no-inline-style

`css-no-inline-style`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/css-no-inline-style.json)

style="…" cannot be responsive, hover or animated and starts a specificity war. Static styling goes in the stylesheet; a runtime value goes in as a custom property (style="--progress: 73%").

The rule it holds: [styles-live-in-stylesheets](../../rules/web/styles-live-in-stylesheets.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.stories.*`, `**/*.html`, `**/email/**`, `**/emails/**`, `**/mail/**`.

## The pattern

Flags ``.

```
\bstyle\s*=\s*(?:\"(?!\s*--)|'(?!\s*--)|\{\{(?!\s*['\"]--))
```

## Refused

```
<div style={{ width: 240, color: 'red' }}>
<span style="margin-top:6px">
```

## Passes

```
<div className="bar" style={{ '--progress': `${pct}%` }}>
<span style="--gap: 6px">
```
