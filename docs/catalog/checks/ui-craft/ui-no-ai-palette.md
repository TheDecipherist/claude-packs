<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-ai-palette

`ui-no-ai-palette`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-ai-palette.json)

Purple and violet gradients are the most recognizable tell of generated UI. Use the project's palette.

The rule it holds: [no-generated-look](../../rules/ui-craft/no-generated-look.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
\bfrom-(?:purple|violet|indigo|fuchsia)-\d+\b|linear-gradient\([^)\n]*\b(?:purple|violet|indigo)\b
```

## Refused

```
<div className="bg-gradient-to-r from-purple-500 to-pink-500" />
```

## Passes

```
<div className="bg-surface text-ink" />
```
