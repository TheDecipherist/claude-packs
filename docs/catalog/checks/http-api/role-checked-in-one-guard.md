<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# role-checked-in-one-guard

`role-checked-in-one-guard`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/role-checked-in-one-guard.json)

Copies of a security gate drift apart without any diff showing it, and the weakest copy decides what is exposed.

The rule it holds: [routes-scope-to-the-caller](../../rules/http-api/routes-scope-to-the-caller.md).

It reads `**/app/api/**/route.ts`, `**/app/api/**/route.js`, `**/routes/**/*.ts`, `**/routes/**/*.js`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\brole\s*[!=]==?\s*['\"]admin['\"]|\.role\s*[!=]==?\s*['\"]admin['\"]
```

## Refused

```
if (session.user.role !== 'admin') return forbidden();
```

## Passes

```
const denied = await adminGuard();
if (denied) return denied;
```
