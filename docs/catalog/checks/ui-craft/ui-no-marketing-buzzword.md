<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-marketing-buzzword

`ui-no-marketing-buzzword`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-marketing-buzzword.json)

Filler that fits any product says nothing about this one. Say what it does.

The rule it holds: [interface-copy](../../rules/ui-craft/interface-copy.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags `i`.

```
\b(?:world-class|enterprise-grade|next-generation|next-gen|cutting-edge|best-in-class|revolutionary|empowers?|supercharges?|streamlines?)\b
```

## Refused

```
<p>Empower your team with world-class tools.</p>
```

## Passes

```
<p>Find a customer's last order in one search.</p>
```
