<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# key-from-index

`key-from-index`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/key-from-index.json)

An index as a key moves state between rows when one is removed.

The rule it holds: [accessibility](../../rules/web/accessibility.md).

It reads `**/*.tsx`, `**/*.jsx`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\bkey=\{\s*(?:i|idx|index)\s*\}
```

## Refused

```
rows.map((r, i) => <Row key={i} />)
```

## Passes

```
rows.map((r) => <Row key={r.id} />)
```
