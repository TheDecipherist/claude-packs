<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# pg-timestamptz

`pg-timestamptz`, a lesson check of the `postgres` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/postgres/checks/pg-timestamptz.json)

timestamp keeps no time zone, so the same value means different moments on different servers.

The rule it holds: [postgres-types-say-what-they-hold](../../rules/postgres/postgres-types-say-what-they-hold.md).

It reads `**/*.sql`, leaving out `**/node_modules/**`, `**/vendor/**`, `**/target/**`, `**/dist/**`.

## The pattern

Flags `im`.

```
^(?![ \t]*--)(?![^\n]*pg: allow)(?:[^\n]*[(,\s])?"?\w+"?\s+TIMESTAMP\b(?:\s*\(\d\))?(?!\s+WITH\s+TIME\s+ZONE)
```

## Refused

```
created_at timestamp NOT NULL
```

## Passes

```
created_at timestamptz NOT NULL
```
