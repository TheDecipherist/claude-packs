<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# dialog-needs-role

`dialog-needs-role`, a lesson check of the `react` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/react/checks/dialog-needs-role.json)

A modal with no role is a blank page to a screen reader.

The rule it holds: [react-accessible-controls](../../rules/react/react-accessible-controls.md).

It reads `**/*.tsx`, `**/*.jsx`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``, mode `needs`.

```
\bfixed inset-0\b
```

## Refused

```
<div className="fixed inset-0 z-50"><div>x</div></div>
```

## Passes

```
<div role="dialog" aria-modal="true" className="fixed inset-0"></div>
```
