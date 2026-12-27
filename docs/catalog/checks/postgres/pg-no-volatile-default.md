<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# pg-no-volatile-default

`pg-no-volatile-default`, a lesson check of the `postgres` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/postgres/checks/pg-no-volatile-default.json)

A volatile default rewrites the whole table under an exclusive lock. `now()` is not volatile, and stays allowed.

The rule it holds: [postgres-migrations-never-stop-traffic](../../rules/postgres/postgres-migrations-never-stop-traffic.md).

It reads `**/*.sql`, leaving out `**/node_modules/**`, `**/vendor/**`, `**/target/**`, `**/dist/**`.

## The pattern

Flags `im`.

```
^(?![ \t]*--)(?![^\n]*pg: allow)[ \t]*(?:ALTER\s+TABLE\s+\S+\s+)?ADD\s+(?:COLUMN\s+)?(?:IF\s+NOT\s+EXISTS\s+)?"?\w+"?\s+[^,;]*?\bDEFAULT\b[^,;]*?\b(?:gen_random_uuid|uuid_generate_v\d\w*|uuidv[47]|clock_timestamp|random|nextval|timeofday)\s*\(
```

## Refused

```
ALTER TABLE t ADD COLUMN token uuid DEFAULT gen_random_uuid();
```

## Passes

```
ALTER TABLE t ADD COLUMN created_at timestamptz DEFAULT now();
```
