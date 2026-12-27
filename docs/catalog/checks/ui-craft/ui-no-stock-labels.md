<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-stock-labels

`ui-no-stock-labels`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-stock-labels.json)

"Get started" and "Learn more" say nothing about what happens. Name the button for what it does.

The rule it holds: [interface-copy](../../rules/ui-craft/interface-copy.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags `i`.

```
>\s*(?:Get started|Learn more)\s*<
```

## Refused

```
<Button>Get started</Button>
```

## Passes

```
<Button>Create your first project</Button>
```
