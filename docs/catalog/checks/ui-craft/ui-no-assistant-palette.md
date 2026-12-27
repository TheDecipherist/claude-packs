<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-assistant-palette

`ui-no-assistant-palette`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-assistant-palette.json)

Cream with terracotta is the most recognisable generated look. Use the project's palette.

The rule it holds: [no-generated-look](../../rules/ui-craft/no-generated-look.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags `i`.

```
#(?:d97757|da7756|c15f3c|cc785c|bd5d3a|f0eee6|faf9f5|f5f4ed|eeece2|e8e6dc)\b
```

## Refused

```
.accent { color: #d97757; }
```

## Passes

```
.accent { color: var(--brand-blue); }
```
