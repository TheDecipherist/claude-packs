<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-transition-all

`ui-no-transition-all`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-transition-all.json)

`transition: all` animates properties you never meant to, and costs layout work. List the properties.

The rule it holds: [motion-is-rare](../../rules/ui-craft/motion-is-rare.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
transition:\s*all\b|\btransition-all\b
```

## Refused

```
.card { transition: all 0.2s; }
```

## Passes

```
.card { transition: transform 0.2s, opacity 0.2s; }
```
