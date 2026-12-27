<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Dates and numbers are formatted for the reader, and line up

`dates-and-numbers`, a rule of the `ui-craft` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/ui-craft/rules/dates-and-numbers.md)

Always do:
- Format with `Intl.DateTimeFormat` and `Intl.NumberFormat`, in the reader's locale.
- Use `font-variant-numeric: tabular-nums` where numbers are compared in a column.
- Guard a rendered date against hydration mismatch between server and client.
- Mark brand names and code tokens `translate="no"`.

Never do:
- Build a date by hand from its parts (`ui-intl-for-dates`).

## Check
Lesson check for this rule: `ui-intl-for-dates`.
