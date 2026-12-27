<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-furniture-text

`ui-no-furniture-text`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-furniture-text.json)

Furniture text decorates a page with facts nobody asked for. A section heading can simply say Pricing.

The rule it holds: [interface-copy](../../rules/ui-craft/interface-copy.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags `i`.

```
\b(?:Field notes|Quietly trusted by|Scroll to explore|Scroll down|Stage\s*0\d|Available for work|Est\.\s*(?:19|20)\d\d)\b
```

## Refused

```
<p>Est. 2024</p>
<p>Scroll down</p>
```

## Passes

```
<h2>Pricing</h2>
<p>Plans for one person or a team.</p>
```
