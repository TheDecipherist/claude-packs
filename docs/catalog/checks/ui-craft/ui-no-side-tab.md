<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-side-tab

`ui-no-side-tab`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-side-tab.json)

A thick coloured border down one side of a card is the most recognizable generated-UI tell. Use a tone step, or nothing.

The rule it holds: [no-generated-look](../../rules/ui-craft/no-generated-look.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
\bborder-l-(?:[2-9]|\[[2-9]px\])\s+border-(?!transparent)[\w-]+
```

## Refused

```
<div className="border-l-4 border-blue-500 p-4" />
```

## Passes

```
<div className="bg-surface-2 p-4" />
```
