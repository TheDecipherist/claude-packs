<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# objectid-equals

`objectid-equals`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/objectid-equals.json)

Comparing ObjectIds by toHexString() is four calls and a string compare where ObjectId.equals exists and also accepts a string.

The rule it holds: [writes-are-atomic](../../rules/mongo/writes-are-atomic.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
toHexString\(\)\s*[!=]==?\s*[\w.]*toHexString\(\)
```

## Refused

```
if (o._id.toHexString() === parent._id.toHexString())
```

## Passes

```
if (o._id.equals(parent._id))
```
