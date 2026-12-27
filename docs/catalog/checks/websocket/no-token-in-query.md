<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-token-in-query

`no-token-in-query`, a lesson check of the `websocket` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/websocket/checks/no-token-in-query.json)

A token in a URL lands in logs, history and proxies.

The rule it holds: [identity-comes-from-the-connection](../../rules/websocket/identity-comes-from-the-connection.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
searchParams\.get\(\s*['"](?:token|api_?key|access_token|secret)['"]
```

## Refused

```
const token = url.searchParams.get('token');
```

## Passes

```
const token = await firstMessageToken(ws);
```
