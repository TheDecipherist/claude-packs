<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-collection-from-request

`no-collection-from-request`, a lesson check of the `dynamic-data` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/dynamic-data/checks/no-collection-from-request.json)

A collection named by the request reaches every collection. Resolve it through an allowlist, switched on.

The rule it holds: [every-dynamic-surface-has-a-boundary](../../rules/dynamic-data/every-dynamic-surface-has-a-boundary.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\.collection\(\s*(?:req|request|ctx)\.(?:params|query|body)\b|\.collection\(\s*params\.\w+
```

## Refused

```
const rows = await db.collection(req.params.collection).find({}).toArray();
```

## Passes

```
const def = definitions.get(req.params.collection);
const rows = await gateway.find(def, scope);
```
