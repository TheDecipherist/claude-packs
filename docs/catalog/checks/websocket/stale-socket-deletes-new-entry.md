<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# stale-socket-deletes-new-entry

`stale-socket-deletes-new-entry`, a lesson check of the `websocket` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/websocket/checks/stale-socket-deletes-new-entry.json)

A dead socket's late close must not delete its reconnected successor's entry.

The rule it holds: [identity-comes-from-the-connection](../../rules/websocket/identity-comes-from-the-connection.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\.on\(\s*['"]close['"](?:(?!===\s*ws\b)[\s\S]){0,120}?\.delete\(\s*(?:connectionId|key|id|hostname)\s*\)
```

## Refused

```
ws.on('close', () => {
  connections.delete(connectionId);
});
```

## Passes

```
ws.on('close', () => {
  if (connections.get(connectionId)?.ws === ws) connections.delete(connectionId);
});
```
