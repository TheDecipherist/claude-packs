<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# pg-index-concurrently

`pg-index-concurrently`, a lesson check of the `postgres` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/postgres/checks/pg-index-concurrently.json)

A plain CREATE INDEX blocks every write to a live table until it finishes.

The rule it holds: [postgres-migrations-never-stop-traffic](../../rules/postgres/postgres-migrations-never-stop-traffic.md).

It reads `**/*.sql`, leaving out `**/node_modules/**`, `**/vendor/**`, `**/target/**`, `**/dist/**`.

## The pattern

Flags `im`.

```
^(?![ \t]*--)(?![^\n]*pg: allow)[ \t]*CREATE\s+(?:UNIQUE\s+)?INDEX\s+(?!CONCURRENTLY\b)(?:IF\s+NOT\s+EXISTS\s+)?(?:"?\w+"?\s+)?ON\s+(?:ONLY\s+)?(?:"?\w+"?\.)?"?(\w+)\b"?(?<!CREATE\s+(?:UNLOGGED\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:"?\w+"?\.)?"?\1"?[\s(][\s\S]*)
```

## Refused

```
CREATE INDEX i ON t (a);
```

## Passes

```
CREATE TABLE t (a int);
CREATE INDEX i ON t (a);
```
