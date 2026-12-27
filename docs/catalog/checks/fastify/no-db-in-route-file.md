<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-db-in-route-file

`no-db-in-route-file`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/no-db-in-route-file.json)

A route file is request-in, handler-call, response-out. A collection call or external fetch here is business logic in the wrong layer; move it to handlers/ and adapters/.

The rule it holds: [three-layers](../../rules/fastify/three-layers.md).

It reads `**/routes/**`, `**/app/api/**/route.ts`, `**/app.ts`, `**/server.ts`, `**/ui/**/*.ts`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\.(?:aggregate|insertOne|insertMany|updateOne|updateMany|deleteOne|deleteMany|bulkWrite|findOneAndUpdate|countDocuments)\s*\(|\bcollection\s*\(
```

## Refused

```
app.get('/api/v1/sessions', async () => sessionsCollection().aggregate([{ $match: { deleted: false } }]).toArray());
```

## Passes

```
app.get('/api/v1/sessions', async (req) => listSessions(parse(req)));
```
