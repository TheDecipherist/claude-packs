<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# a11y-no-clickable-div

`a11y-no-clickable-div`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/a11y-no-clickable-div.json)

A div/span with onClick is not focusable, does not fire on Enter/Space and is announced as nothing. <button> for actions, <a href> for navigation.

The rule it holds: [accessibility](../../rules/web/accessibility.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.stories.*`.

## The pattern

Flags ``.

```
<(?:div|span|li|td|p)\b(?![^>]*\binset-0\b)[^>]*\bon[Cc]lick\s*=
```

## Refused

```
<div onClick={open}>Open</div>
```

## Passes

```
<button type="button" onClick={open}>Open</button>
```
