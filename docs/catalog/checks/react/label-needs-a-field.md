<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# label-needs-a-field

`label-needs-a-field`, a lesson check of the `react` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/react/checks/label-needs-a-field.json)

A label tied to no field neither names it nor focuses it on a click.

The rule it holds: [react-accessible-controls](../../rules/react/react-accessible-controls.md).

It reads `**/*.tsx`, `**/*.jsx`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
<label\b(?![^>]*htmlFor)[^>]*>[^<]*</label>
```

## Refused

```
<label className="x">Email</label><input />
```

## Passes

```
<label htmlFor="e">Email</label><input id="e" />
```
