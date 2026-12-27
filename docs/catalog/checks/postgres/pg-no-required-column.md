<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# pg-no-required-column

`pg-no-required-column`, a lesson check of the `postgres` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/postgres/checks/pg-no-required-column.json)

A NOT NULL column with no default fails on any table that has rows. Add it nullable, backfill, then tighten.

The rule it holds: [postgres-migrations-never-stop-traffic](../../rules/postgres/postgres-migrations-never-stop-traffic.md).

It reads `**/*.sql`, leaving out `**/node_modules/**`, `**/vendor/**`, `**/target/**`, `**/dist/**`.

## The pattern

Flags `im`.

```
^(?![ \t]*--)(?![^\n]*pg: allow)[ \t]*(?:ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:ONLY\s+)?(?:"?\w+"?\.)?"?(\w+)\b"?(?<!CREATE\s+(?:UNLOGGED\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:"?\w+"?\.)?"?\1"?[\s(][\s\S]*)\s+)ADD\s+(?:COLUMN\s+)?(?:IF\s+NOT\s+EXISTS\s+)?(?!CONSTRAINT\b|PRIMARY\b|UNIQUE\b|FOREIGN\b|CHECK\b|EXCLUDE\b)"?\w+"?\s+(?![^,;]*\b(?:DEFAULT|GENERATED)\b)[^,;]*\bNOT\s+NULL\b
```

## Refused

```
ALTER TABLE t ADD COLUMN owner_id bigint NOT NULL;
```

## Passes

```
ALTER TABLE t ADD COLUMN owner_id bigint NOT NULL DEFAULT 0;
```
