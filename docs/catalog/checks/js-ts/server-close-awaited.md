<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# server-close-awaited

`server-close-awaited`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/server-close-awaited.json)

A process that exits before server.close() finishes drops the requests in flight.

The rule it holds: [outbound-calls-have-a-limit](../../rules/js-ts/outbound-calls-have-a-limit.md).

It reads `**/server.ts`, `**/server.js`, `**/server.mjs`, `**/src/index.ts`, `**/src/main.ts`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
(?<!await\s)\bserver\.close\(\s*\)\s*;
```

## Refused

```
server.close();
await closeDb();
```

## Passes

```
await new Promise((r) => server.close(r));
await closeDb();
```
