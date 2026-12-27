<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# field-map-over-if-runs

`field-map-over-if-runs`, a lesson check of the `base` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/base/checks/field-map-over-if-runs.json)

Three or more ifs in a row on fields of the same object (if (args.filter?.flag !== undefined) filter.flags = …) grow by one line per field forever. A field table plus one loop keeps every field in one place and makes the next field one table row.

The rule it holds: [field-map-over-if-runs](../../rules/base/field-map-over-if-runs.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/*.min.js`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*_test.*`.

## The pattern

Flags ``.

```
if\s*\(\s*!?\s*([A-Za-z_$][\w$]*(?:(?:\?\.|\.|->)[A-Za-z_$][\w$]*)*)(?:\?\.|\.|->)[A-Za-z_$][\w$]*\s*(?:(?:!==?|===?)\s*(?:undefined|null|nullptr)\s*)?\)[^\n]*\n(?:[^\n]*\n){0,3}?\s*if\s*\(\s*!?\s*\1(?:\?\.|\.|->)[A-Za-z_$][\w$]*\s*(?:(?:!==?|===?)\s*(?:undefined|null|nullptr)\s*)?\)[^\n]*\n(?:[^\n]*\n){0,3}?\s*if\s*\(\s*!?\s*\1(?:\?\.|\.|->)[A-Za-z_$][\w$]*\s*(?:(?:!==?|===?)\s*(?:undefined|null|nullptr)\s*)?\)
```

## Refused

```
  if (args.filter?.flag !== undefined) filter.flags = args.filter.flag;
  if (args.filter?.kind !== undefined) filter.kind = args.filter.kind;
  if (args.filter?.path !== undefined) filter.path = { $regex: escapeRe(args.filter.path) };
```

## Passes

```
const FILTER_FIELDS = {
  flag: (v) => ({ flags: v }),
  kind: (v) => ({ kind: v }),
  path: (v) => ({ path: { $regex: escapeRe(v) } }),
};
for (const [k, put] of Object.entries(FILTER_FIELDS)) if (args.filter?.[k] !== undefined) Object.assign(filter, put(args.filter[k]));
if (a.x) f();
if (b.y) g();
if (c.z) h();
```
