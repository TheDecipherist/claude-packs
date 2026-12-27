<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# key-lookup-is-hashed

`key-lookup-is-hashed`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/key-lookup-is-hashed.json)

One database read, backup or log then yields every customer's working credential.

The rule it holds: [keys-hashed-input-picked](../../rules/mongo/keys-hashed-input-picked.md).

, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\$match:\s*\{\s*(?:apiKey|token)\b|find(?:One)?\(\s*\{\s*(?:apiKey|token)\b
```

## Refused

```
col.aggregate([{ $match: { apiKey } }]);
```

## Passes

```
col.aggregate([{ $match: { apiKeyHash: sha256(apiKey) } }]);
```
