<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-non-null-after-findone

`no-non-null-after-findone`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/no-non-null-after-findone.json)

(await findOne())! after a write turns a race (purge, archive) into a TypeError reported as INTERNAL. Return the document from findOneAndUpdate, or handle null.

The rule it holds: [writes-are-atomic](../../rules/mongo/writes-are-atomic.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\(\s*await\s+[^()]*findOne\s*\((?:[^()]|\([^()]*\))*\)\s*\)\s*!|\bawait\s+[\w.]*findOne\s*\((?:[^()]|\([^()]*\))*\)\s*;[^;]{0,120}?\b(\w+)!\)
```

## Refused

```
return (await goals.findOne({ _id: r.insertedId }))!;
const experiment = await scope.experiments.findOne({ _id });
return { experiment: toResponse(experiment!) };
```

## Passes

```
const doc = await goals.findOneAndUpdate(filter, update, { upsert: true, returnDocument: 'after' });
if (doc === null) throw new AdmiralError(ErrorCodes.NOT_FOUND, 'goal vanished');
```
