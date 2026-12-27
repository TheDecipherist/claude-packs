<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# update-then-reread

`update-then-reread`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/update-then-reread.json)

updateOne followed by findOne/findOrder to return the document is two round trips where findOneAndUpdate({ returnDocument: 'after' }) is one.

The rule it holds: [writes-are-atomic](../../rules/mongo/writes-are-atomic.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\.updateOne\s*\((?:[^()]|\([^()]*\))*\)\s*;\s*(?:return\s+)?(?:\w+\s*=\s*)?(?:await\s+)?[\w.]*find(?:One|Order|Session|Message)\s*\(
```

## Refused

```
await scope.workorders.updateOne({ number }, { $set: { status: 'sent' } });
return findOrder(scope, number);
```

## Passes

```
return scope.workorders.findOneAndUpdate({ number }, { $set: { status: 'sent' } }, { returnDocument: 'after' });
```
