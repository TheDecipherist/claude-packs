<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# role-sees-all-tenants

`role-sees-all-tenants`, a lesson check of the `multi-tenant` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/multi-tenant/checks/role-sees-all-tenants.json)

A role inside a tenant must never decide a query across tenants.

The rule it holds: [no-role-crosses-a-tenant](../../rules/multi-tenant/no-role-crosses-a-tenant.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, `**/*.go`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/*_test.go`.

## The pattern

Flags ``.

```
role\s*===\s*(?:UserRole\.)?['"]?[Oo]wner['"]?\s*\?\s*\[\]|role\s*!==\s*(?:UserRole\.)?['"]?[Oo]wner['"]?\s*&&\s*\w+\._id|\bif\s+[\w.]*[Rr]ole\s*==\s*(?:[\w.]*\.)?(?:"[Oo]wner"|Role[Oo]wner|[Oo]wner)\s*\{\s*\w+\s*:?=\s*bson\.[MD]\{\s*\}|\bif\s+[\w.]*[Rr]ole\s*!=\s*(?:[\w.]*\.)?(?:"[Oo]wner"|Role[Oo]wner|[Oo]wner)\s*\{\s*\w+\[\s*"_id"\s*\]\s*=
```

## Refused

```
const pipeline = user.role === UserRole.Owner
  ? []
  : [{ $match: { _id: id } }];
```

## Passes

```
const pipeline = [{ $match: { _id: new ObjectId(user.company_id) } }];
```
