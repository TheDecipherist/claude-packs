<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-intl-for-dates

`ui-intl-for-dates`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-intl-for-dates.json)

A date built from its parts is wrong for most of the world. Use Intl.DateTimeFormat.

The rule it holds: [dates-and-numbers](../../rules/ui-craft/dates-and-numbers.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
\.getMonth\(\)\s*\+\s*1\b
```

## Refused

```
const d = `${t.getMonth() + 1}/${t.getDate()}`;
```

## Passes

```
const d = new Intl.DateTimeFormat(locale).format(t);
```
