<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# pg-fk-not-valid

`pg-fk-not-valid`, a lesson check of the `postgres` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/postgres/checks/pg-fk-not-valid.json)

A foreign key locks both tables while it scans. Add it NOT VALID, then VALIDATE it in another transaction.

The rule it holds: [postgres-migrations-never-stop-traffic](../../rules/postgres/postgres-migrations-never-stop-traffic.md).

It reads `**/*.sql`, leaving out `**/node_modules/**`, `**/vendor/**`, `**/target/**`, `**/dist/**`.

## The pattern

Flags `im`.

```
^(?![ \t]*--)(?![^\n]*pg: allow)[ \t]*ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:ONLY\s+)?(?:"?\w+"?\.)?"?(\w+)\b"?(?<!CREATE\s+(?:UNLOGGED\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:"?\w+"?\.)?"?\1"?[\s(][\s\S]*)\s+ADD\s+(?:CONSTRAINT\s+\S+\s+)?FOREIGN\s+KEY\b(?![^;]{0,400}\bNOT\s+VALID\b)
```

## Refused

```
ALTER TABLE t ADD FOREIGN KEY (a) REFERENCES u (id);
```

## Passes

```
ALTER TABLE t ADD FOREIGN KEY (a) REFERENCES u (id) NOT VALID;
```
