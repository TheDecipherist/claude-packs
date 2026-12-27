<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# pg-no-money

`pg-no-money`, a lesson check of the `postgres` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/postgres/checks/pg-no-money.json)

The money type rounds to one locale's fraction and holds no currency.

The rule it holds: [postgres-types-say-what-they-hold](../../rules/postgres/postgres-types-say-what-they-hold.md).

It reads `**/*.sql`, leaving out `**/node_modules/**`, `**/vendor/**`, `**/target/**`, `**/dist/**`.

## The pattern

Flags `im`.

```
^(?![ \t]*--)(?![^\n]*pg: allow)(?:[^\n]*[(,\s])?"?\w+"?\s+MONEY\b
```

## Refused

```
price money NOT NULL
```

## Passes

```
price_cents bigint NOT NULL
```
