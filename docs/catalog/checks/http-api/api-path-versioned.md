<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# api-path-versioned

`api-path-versioned`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/api-path-versioned.json)

An unversioned API route cannot change without breaking every client.

The rule it holds: [apis-are-versioned](../../rules/http-api/apis-are-versioned.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/data/**`, `**/docs/**`.

## The pattern

Flags ``.

```
\.(?:use|all|get|post|put|patch|delete|route)\s*\(\s*['"`]/(?:[\w-]+/)?api/(?!v\d+(?:/|['"`]))
```

## Refused

```
app.use('/api/sessions', router);
app.get('/api/orders', handler);
router.get('/adminTools/api/config', handler);
```

## Passes

```
app.use('/api/v1/sessions', router);
app.get('/api/v2/orders', handler);
```
