<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# driver-outside-gateway

`driver-outside-gateway`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/driver-outside-gateway.json)

MongoClient, db.collection() and getDb() belong to the gateway. A raw collection here bypasses session scoping, id rehydration and the one place that knows the collections; use the gateway's exported functions or its typed scope.

The rule it holds: [driver-only-in-gateway](../../rules/mongo/driver-only-in-gateway.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\.collection\s*(?:<[^>]*>)?\s*\(|\bgetDb\s*\(\s*\)\s*\.|\bclient\.db\s*\(|\b\w+(?:Col|Coll|Collection)\s*\(\s*\)\s*\.\s*(?:find|insert|update|delete|aggregate|bulkWrite)
```

## Refused

```
const rows = await getDb().collection('sessions').find({}).toArray();
const r = await sessionsCollection().findOne({ id });
```

## Passes

```
const rows = await listSessions(ownerId);
await scope.experiments.insertOne(doc);
```
