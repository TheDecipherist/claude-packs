<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-placeholder-names

`ui-no-placeholder-names`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-placeholder-names.json)

Placeholder people and companies say nobody looked at this. Use believable sample data, listed for the owner.

The rule it holds: [data-tells-the-truth](../../rules/ui-craft/data-tells-the-truth.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
\b(?:John Doe|Jane Doe|Acme(?: Inc| Corp)?|User \d+|Lorem Corp)\b
```

## Refused

```
<td>John Doe</td>
```

## Passes

```
<td>Mia Lund</td>
```
