<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# key-is-not-a-display-name

`key-is-not-a-display-name`, a lesson check of the `dynamic-data` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/dynamic-data/checks/key-is-not-a-display-name.json)

A display name as a tenant key orphans the data on a rename. Key on an immutable id.

The rule it holds: [one-fact-one-place](../../rules/dynamic-data/one-fact-one-place.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\b(?:brand|tenant|company|org|organization|account|client)(?:Name)?\s*:\s*[\w.]+\.(?:name|title|displayName|label)\b
```

## Refused

```
const row = { brand: tenant.name, sku };
```

## Passes

```
const row = { tenantId: tenant._id, sku };
```
