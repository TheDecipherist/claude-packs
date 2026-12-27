<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# client-calls-a-version

`client-calls-a-version`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/client-calls-a-version.json)

A client that calls an unversioned path breaks the day the API changes.

The rule it holds: [apis-are-versioned](../../rules/http-api/apis-are-versioned.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/data/**`, `**/docs/**`.

## The pattern

Flags ``.

```
\b(?:fetch|axios(?:\.\w+)?|api\.\w+)\(\s*['"`]/api/(?!v\d+(?:/|['"`])|auth/|health)
```

## Refused

```
const r = await fetch('/api/orders');
```

## Passes

```
const r = await fetch(`${API}/orders`);
const s = await fetch('/api/v1/orders');
await fetch('/api/auth/session');
```
