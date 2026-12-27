<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# pg-concurrently-in-txn

`pg-concurrently-in-txn`, a lesson check of the `postgres` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/postgres/checks/pg-concurrently-in-txn.json)

CREATE INDEX CONCURRENTLY cannot run in a transaction: the migration fails when it runs.

The rule it holds: [postgres-migrations-never-stop-traffic](../../rules/postgres/postgres-migrations-never-stop-traffic.md).

It reads `**/*.sql`, leaving out `**/node_modules/**`, `**/vendor/**`, `**/target/**`, `**/dist/**`.

## The pattern

Flags `im`.

```
^[ \t]*(?:BEGIN|START\s+TRANSACTION)\b[^\n]*;(?:(?!^[ \t]*(?:COMMIT|END|ROLLBACK)\b)[\s\S])*?\bCONCURRENTLY\b
```

## Refused

```
BEGIN;
CREATE INDEX CONCURRENTLY i ON t (a);
COMMIT;
```

## Passes

```
CREATE INDEX CONCURRENTLY i ON t (a);
```
