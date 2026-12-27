<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-gradient-text

`ui-no-gradient-text`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-gradient-text.json)

Gradient text is decoration, not meaning, and fails contrast at its light end.

The rule it holds: [no-generated-look](../../rules/ui-craft/no-generated-look.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
\bbg-clip-text\b|background-clip:\s*text
```

## Refused

```
<h1 className="bg-clip-text text-transparent">Hello</h1>
```

## Passes

```
<h1 className="text-ink">Hello</h1>
```
