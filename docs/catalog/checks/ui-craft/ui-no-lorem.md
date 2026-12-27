<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-lorem

`ui-no-lorem`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-lorem.json)

Placeholder copy reached the source. Write real words, or sample ones listed for the owner.

The rule it holds: [interface-copy](../../rules/ui-craft/interface-copy.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags `i`.

```
\blorem ipsum\b|\bdolor sit amet\b
```

## Refused

```
<p>Lorem ipsum dolor sit amet</p>
```

## Passes

```
<p>Find an order in one search.</p>
```
