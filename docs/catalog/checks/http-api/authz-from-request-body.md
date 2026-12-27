<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# authz-from-request-body

`authz-from-request-body`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/authz-from-request-body.json)

What a caller may do comes from what the server stored, never from the request.

The rule it holds: [routes-scope-to-the-caller](../../rules/http-api/routes-scope-to-the-caller.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
req\.body\??\.(?:applied_to|role|company_id|tenant_id|owner_id|is_admin)\b
```

## Refused

```
const appliedTo = req.body?.applied_to ?? [];
```

## Passes

```
const appliedTo = stored.applied_to;
```
