<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# icon-button-needs-name

`icon-button-needs-name`, a lesson check of the `react` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/react/checks/icon-button-needs-name.json)

A button with only an icon has no name for anyone who cannot see it.

The rule it holds: [react-accessible-controls](../../rules/react/react-accessible-controls.md).

It reads `**/*.tsx`, `**/*.jsx`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
<button\b(?![^>]*(?:aria-label|title=))[^>]*>\s*<[A-Z]\w*\b[^>]*/>\s*</button>
```

## Refused

```
<button onClick={f}><X className="w-4" /></button>
```

## Passes

```
<button aria-label="Close" onClick={f}><X /></button>
```
