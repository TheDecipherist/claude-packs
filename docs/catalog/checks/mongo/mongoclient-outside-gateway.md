<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# mongoclient-outside-gateway

`mongoclient-outside-gateway`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/mongoclient-outside-gateway.json)

A second MongoClient is a second connection pool. The client lives in the gateway (cached on globalThis) or in a one-off script, nowhere else.

The rule it holds: [one-client-one-pool](../../rules/mongo/one-client-one-pool.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\bnew\s+MongoClient\s*\(
```

## Refused

```
const client = new MongoClient(uri);
```

## Passes

```
const db = await getDb();
```
