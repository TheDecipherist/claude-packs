<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# bulk-over-many

`bulk-over-many`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/bulk-over-many.json)

Multi-document writes go through one bulkWrite built from an ops array. insertMany/updateMany are the smell this exists to catch; a deliberate one-off says why in a comment on the same line.

The rule it holds: [reads-aggregate-writes-bulk](../../rules/mongo/reads-aggregate-writes-bulk.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/gateway.*`, `**/gateway/**`.

## The pattern

Flags `m`.

```
^(?!.*//).*\.(insertMany|updateMany)\s*\(
```

## Refused

```
await col.insertMany(docs);
```

## Passes

```
await col.bulkWrite(docs.map((d) => ({ insertOne: { document: d } })));
await col.updateMany(f, u); // mongo: one-off backfill, idempotent
```
