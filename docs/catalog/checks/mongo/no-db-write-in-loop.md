<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-db-write-in-loop

`no-db-write-in-loop`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/no-db-write-in-loop.json)

A write per iteration is a round trip per iteration. Collect the ops and run one bulkWrite, or update one document with arrayFilters.

The rule it holds: [writes-are-atomic](../../rules/mongo/writes-are-atomic.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\bfor\s*(?:await\s*)?\([^)]*\)\s*\{[^{}]*?\bawait\s+[\w.()]*\.(?:insertOne|updateOne|deleteOne|replaceOne|findOneAndUpdate)\s*\(
```

## Refused

```
for (const s of steps) {
  await scope.workorders.updateOne({ number }, { $set: { [`plan.$[s].status`]: 'done' } });
}
```

## Passes

```
await scope.workorders.bulkWrite(steps.map((s) => ({ updateOne: { filter: { number }, update: { $set: { 'plan.$[s].status': 'done' } }, arrayFilters: [{ 's.qid': s.qid }] } })));
```
