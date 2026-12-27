<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# watch-not-poll

`watch-not-poll`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/watch-not-poll.json)

A deadline loop that sleeps and re-queries is ~130 round trips per wait. A change stream or a findOneAndUpdate wake-up costs one.

The rule it holds: [writes-are-atomic](../../rules/mongo/writes-are-atomic.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\bwhile\s*\(\s*Date\.now\s*\(\)\s*<[^{]*\{[\s\S]{0,400}?\bawait\s+(?:sleep|delay|setTimeout|wait)\s*\(
```

## Refused

```
while (Date.now() < deadline) {
  const op = await fileops.findOne({ _id });
  if (op?.status !== 'pending') return op;
  await sleep(150);
}
```

## Passes

```
const stream = fileops.watch([{ $match: { 'documentKey._id': _id } }]);
const next = await Promise.race([stream.next(), timeout]);
```
