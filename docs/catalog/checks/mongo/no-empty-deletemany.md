<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-empty-deletemany

`no-empty-deletemany`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/no-empty-deletemany.json)

deleteMany with an empty filter wipes the collection. Name what to delete; if the store upserts on a stable key, ask whether the delete is needed at all.

The rule it holds: [deletes-name-what-dies](../../rules/mongo/deletes-name-what-dies.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\.deleteMany\s*\(\s*(\{\s*\})?\s*\)
```

## Refused

```
await col.deleteMany({});
```

## Passes

```
await col.deleteMany({ sessionId, status: 'expired' });
```
