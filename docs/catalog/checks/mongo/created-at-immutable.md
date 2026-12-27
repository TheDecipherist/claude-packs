<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# created-at-immutable

`created-at-immutable`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/created-at-immutable.json)

Rewriting created_at to re-sort a queue destroys the audit trail. Add queued_at and sort on that.

The rule it holds: [writes-are-atomic](../../rules/mongo/writes-are-atomic.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\$set\s*:\s*\{[^}]*\bcreated_at\s*:
```

## Refused

```
{ $set: { status: 'open', created_at: now } }
```

## Passes

```
{ $set: { status: 'open', queued_at: now } }
```
