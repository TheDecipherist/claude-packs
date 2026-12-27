<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# pg-not-exists

`pg-not-exists`, a lesson check of the `postgres` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/postgres/checks/pg-not-exists.json)

NOT IN with a subquery returns no rows at all when the subquery holds one NULL, and plans badly.

The rule it holds: [postgres-queries-are-null-safe-and-bounded](../../rules/postgres/postgres-queries-are-null-safe-and-bounded.md).

It reads `**/*.sql`, leaving out `**/node_modules/**`, `**/vendor/**`, `**/target/**`, `**/dist/**`.

## The pattern

Flags `im`.

```
^(?![ \t]*--)(?![^\n]*pg: allow)[^\n]*\bNOT\s+IN\s*\(\s*SELECT\b
```

## Refused

```
DELETE FROM a WHERE id NOT IN (SELECT a_id FROM b);
```

## Passes

```
DELETE FROM a WHERE NOT EXISTS (SELECT 1 FROM b WHERE b.a_id = a.id);
```
