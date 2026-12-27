<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# mongoclient-cached-and-named

`mongoclient-cached-and-named`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/mongoclient-cached-and-named.json)

A MongoClient created without the globalThis cache stacks a new pool on every hot reload, and without appName it is anonymous in the Atlas connection view.

The rule it holds: [one-client-one-pool](../../rules/mongo/one-client-one-pool.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/scripts/**`, `**/migrations/**`, `**/seeds/**`, `**/bin/**`.

## The pattern

Flags ``, mode `needs`.

```
\bnew\s+MongoClient\s*\(
```

## Refused

```
client = new MongoClient(uri, { ignoreUndefined: true });
```

## Passes

```
const g = globalThis as { __mongoClient?: MongoClient };
g.__mongoClient ??= new MongoClient(env.MONGODB_URI, { appName: env.APP_NAME, maxPoolSize: 10 });
let client;
export const getClient = () => (client ??= new MongoClient(uri, { appName: name, maxPoolSize: 10 }));
```
