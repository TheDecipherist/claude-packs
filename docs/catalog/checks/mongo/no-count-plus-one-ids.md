<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-count-plus-one-ids

`no-count-plus-one-ids`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/no-count-plus-one-ids.json)

countDocuments()+1 as an id races: two concurrent creates get the same number and the unique index throws an opaque E11000. Use an $inc counter document with findOneAndUpdate.

The rule it holds: [writes-are-atomic](../../rules/mongo/writes-are-atomic.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
countDocuments\s*\([^;]*\)\s*\)?\s*\+\s*1\b|\bn\s*\+\s*1\s*\}`|\(await\s+[\w.]*countDocuments[^;]*\)\s*\+\s*1
```

## Refused

```
return `WO-${(await scope.countDocuments({ kind: 'work' })) + 1}`;
```

## Passes

```
const c = await counters.findOneAndUpdate({ _id: `wo:${sessionId}` }, { $inc: { n: 1 } }, { upsert: true, returnDocument: 'after' });
return `WO-${c.n}`;
```
