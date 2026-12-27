<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# save-takes-named-paths

`save-takes-named-paths`, a lesson check of the `dynamic-data` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/dynamic-data/checks/save-takes-named-paths.json)

A save that takes the whole body is mass assignment: any field a client sends is written, whatever its role may touch. Check the paths against what the role may write.

The rule it holds: [rules-live-in-the-engine](../../rules/dynamic-data/rules-live-in-the-engine.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\.(?:updateOne|updateMany|findOneAndUpdate|findByIdAndUpdate)\([^;]*\$set\s*:\s*(?:req|request)\.body\b|\.(?:insertOne|replaceOne)\([^;]*(?:req|request)\.body\s*\)
```

## Refused

```
await col.updateOne({ _id: id }, { $set: req.body });
```

## Passes

```
await write(entity, id, patch, { role, scope });
```
