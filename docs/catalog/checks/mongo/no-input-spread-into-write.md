<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-input-spread-into-write

`no-input-spread-into-write`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/no-input-spread-into-write.json)

Whatever field the server trusts later can be set by the client today.

The rule it holds: [keys-hashed-input-picked](../../rules/mongo/keys-hashed-input-picked.md).

, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
(?:insertOne\(|insertMany\(|document:\s*|\$set:\s*)\{\s*\.\.\.(?:req\.body|body|payload|input|event|data|params)\b|\.\.\.(?:req\.body|body)\s*,\s*\n\s*\w+At\b|\.map\(\(?(?:event|e|doc|item)\)?\s*=>\s*\(\{\s*\.\.\.(?:event|e|item)\s*,
```

## Refused

```
await col.insertOne({ ...body, receivedAt: new Date() });
```

## Passes

```
await col.insertOne({ error: input.error, receivedAt: new Date() });
```
