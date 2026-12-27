<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-drop-in-code

`no-drop-in-code`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/no-drop-in-code.json)

dropDatabase()/drop() in application code is an ops runbook action with a human gate, not a script line.

The rule it holds: [deletes-name-what-dies](../../rules/mongo/deletes-name-what-dies.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/data/**`.

## The pattern

Flags ``.

```
\.(dropDatabase|dropCollection)\s*\(|\bcollection\([^)]*\)\s*\.drop\s*\(
```

## Refused

```
await db.dropDatabase();
```

## Passes

```
await col.deleteMany({ sessionId });
```
