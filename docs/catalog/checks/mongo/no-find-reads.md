<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-find-reads

`no-find-reads`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/no-find-reads.json)

Reads are aggregation pipelines: shaping happens in the database and the pipeline is composable data. Add '// mongo: allow find' with a reason for a real exception.

The rule it holds: [reads-aggregate-writes-bulk](../../rules/mongo/reads-aggregate-writes-bulk.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags `m`.

```
^(?!.*//\s*mongo:\s*allow find)(?![^\n]*\.(?:limit|sort)\s*\()[^\n]*[Cc]ollection\b[^\n]*\.find\s*\(|^(?![^\n]*\.(?:limit|sort)\s*\()[^\n]*\.find\s*\(\s*\{[^\n]*\)\s*\.(?:toArray|skip)\s*\(
```

## Refused

```
const docs = await collection.find({ a: 1 }).toArray();
const rows = await collection.find(q).toArray();
```

## Passes

```
const docs = await col.aggregate([{ $match: { a: 1 } }, { $limit: 50 }]).toArray();
const x = items.find((i) => i.id === id);
const last = await collection.find(q).sort({ at: -1 }).limit(20).toArray();
```
