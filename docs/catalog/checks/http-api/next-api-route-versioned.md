<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# next-api-route-versioned

`next-api-route-versioned`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/next-api-route-versioned.json)

A route file outside a version folder is an unversioned API.

The rule it holds: [apis-are-versioned](../../rules/http-api/apis-are-versioned.md).

It reads `**/app/api/**/route.ts`, `**/app/api/**/route.js`, `**/pages/api/**/*.ts`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/api/auth/**`, `**/api/webhook*/**`, `**/api/health/**`, `**/api/cron/**`, `**/app/api/v1/**`, `**/app/api/v2/**`, `**/app/api/v3/**`, `**/app/api/v4/**`, `**/app/api/v5/**`, `**/app/api/v6/**`, `**/app/api/v7/**`, `**/app/api/v8/**`, `**/app/api/v9/**`, `**/pages/api/v1/**`, `**/pages/api/v2/**`, `**/pages/api/v3/**`, `**/pages/api/v4/**`, `**/pages/api/v5/**`, `**/pages/api/v6/**`, `**/pages/api/v7/**`, `**/pages/api/v8/**`, `**/pages/api/v9/**`.

## The pattern

Flags `m`.

```
^export\s+(?:async\s+)?(?:function|const)\s+(?:GET|POST|PUT|PATCH|DELETE)\b
```

## Refused

```
export async function GET(request) {
  return json(rows);
}
```

## Passes

```
export const dynamic = 'force-dynamic';
```
