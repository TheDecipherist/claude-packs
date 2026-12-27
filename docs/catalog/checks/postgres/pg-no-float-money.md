<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# pg-no-float-money

`pg-no-float-money`, a lesson check of the `postgres` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/postgres/checks/pg-no-float-money.json)

A float cannot hold 0.10 exactly, so amounts drift.

The rule it holds: [postgres-types-say-what-they-hold](../../rules/postgres/postgres-types-say-what-they-hold.md).

It reads `**/*.sql`, `**/*.prisma`, leaving out `**/node_modules/**`, `**/vendor/**`, `**/target/**`, `**/dist/**`.

## The pattern

Flags `im`.

```
^(?![ \t]*--)(?![^\n]*pg: allow)(?:[^\n]*[(,\s])?"?(?:\w*_)?(?:price|prices|amount|amounts|cost|costs|balance|balances|fee|fees|tax|taxes|total|totals)(?:_\w*)?"?\s+(?:REAL|FLOAT\d?|DOUBLE\s+PRECISION|Float)\b
```

## Refused

```
unit_price double precision NOT NULL
```

## Passes

```
unit_price numeric(12, 2) NOT NULL
```
