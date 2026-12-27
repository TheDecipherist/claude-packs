<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-pipeline-from-stored-text

`no-pipeline-from-stored-text`, a lesson check of the `dynamic-data` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/dynamic-data/checks/no-pipeline-from-stored-text.json)

A pipeline parsed from stored text runs with no schema, no allowlist and no tenant filter. Compile it from a validated expression tree.

The rule it holds: [every-dynamic-surface-has-a-boundary](../../rules/dynamic-data/every-dynamic-surface-has-a-boundary.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\.aggregate\(\s*JSON\.parse\(
```

## Refused

```
const rows = await col.aggregate(JSON.parse(query.pipeline)).toArray();
```

## Passes

```
const rows = await gateway.run(compile(query.tree), scope);
```
