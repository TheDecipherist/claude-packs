<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-input-needs-autocomplete

`ui-input-needs-autocomplete`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-input-needs-autocomplete.json)

An email, password or phone field with no autocomplete makes everyone type it by hand.

The rule it holds: [forms-never-fight](../../rules/ui-craft/forms-never-fight.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags `i`.

```
<input\b(?![^>]*\bautocomplete)[^>]*\btype=["'{]*(?:email|password|tel)\b
```

## Refused

```
<input type="email" name="email" />
```

## Passes

```
<input type="email" name="email" autoComplete="email" />
```
