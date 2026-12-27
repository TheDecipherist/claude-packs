<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# client-ip-not-leftmost-xff

`client-ip-not-leftmost-xff`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/client-ip-not-leftmost-xff.json)

The left end of that header is written by the client unless the proxy says otherwise, and the code should not depend on a proxy setting nobody can see.

The rule it holds: [routes-validate-and-answer](../../rules/http-api/routes-validate-and-answer.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
x-forwarded-for['\"]\]?\)?[^\n]{0,40}\.split\(|\bforwarded\??\.split\(|['\"]x-forwarded-for['\"]\)\s*\|\||\.get\(['\"]x-forwarded-for['\"]\)\s*\|\|
```

## Refused

```
const ip = req.headers['x-forwarded-for']?.toString().split(',')[0];
```

## Passes

```
const ip = clientIp(req);
```
