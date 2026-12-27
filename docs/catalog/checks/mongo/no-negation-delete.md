<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-negation-delete

`no-negation-delete`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/no-negation-delete.json)

A delete filter on $ne/$nin/$not deletes everything EXCEPT one value; one wrong constant empties the store while reading as a cleanup. Name what to delete, not what to keep, and count first.

The rule it holds: [deletes-name-what-dies](../../rules/mongo/deletes-name-what-dies.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\.delete(Many|One)\s*\([^)]*\$(ne|nin|not)\b
```

## Refused

```
await col.deleteMany({ version: { $ne: current } });
```

## Passes

```
await col.deleteMany({ version: { $in: staleVersions } });
```
