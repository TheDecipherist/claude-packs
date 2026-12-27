<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# route-scopes-to-the-caller

`route-scopes-to-the-caller`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/route-scopes-to-the-caller.json)

Authentication says who is calling; without an owner in the query, every customer's data is one guessed id away.

The rule it holds: [routes-scope-to-the-caller](../../rules/http-api/routes-scope-to-the-caller.md).

It reads `**/app/api/**/route.ts`, `**/app/api/**/route.js`, `**/routes/**/*.ts`, `**/routes/**/*.js`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``, mode `needs`.

```
\b(?:find|get|list|update|delete|search)\w*\(\s*(?:id|siteId|sessionId|params\.id|query\.siteId)\b|\bsiteId:\s*query\.siteId\b
```

## Refused

```
const s = await findSegmentById(id);
return json(s);
```

## Passes

```
const s = await findSegmentById(id, session.user.id);
```
