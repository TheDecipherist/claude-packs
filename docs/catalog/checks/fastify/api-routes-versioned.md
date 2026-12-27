<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# api-routes-versioned

`api-routes-versioned`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/api-routes-versioned.json)

An unversioned API route cannot change without breaking every client. /api/v1/ from the first line.

The rule it holds: [three-layers](../../rules/fastify/three-layers.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/ui/**`, `**/auth/**`, `**/health*`, `**/app/api/**`.

## The pattern

Flags ``.

```
\.(?:get|post|put|patch|delete|route)\s*\(\s*['\"`]/api/(?!v\d+/)
```

## Refused

```
app.get('/api/sessions', handler);
```

## Passes

```
app.get('/api/v1/sessions', handler);
```
