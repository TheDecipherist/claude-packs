<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-uppercase-table-header

`ui-no-uppercase-table-header`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-uppercase-table-header.json)

An uppercase tracked table header is louder than the data. Use small grey sentence case.

The rule it holds: [apps-are-not-pages](../../rules/ui-craft/apps-are-not-pages.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
<th\b[^>]*\buppercase\b
```

## Refused

```
<th className="uppercase text-xs">Name</th>
```

## Passes

```
<th className="text-xs text-muted">Name</th>
```
