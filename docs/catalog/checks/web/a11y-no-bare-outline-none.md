<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# a11y-no-bare-outline-none

`a11y-no-bare-outline-none`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/a11y-no-bare-outline-none.json)

outline: none removes the only focus indicator keyboard users have. Replace it with a :focus-visible style, never remove it bare.

The rule it holds: [accessibility](../../rules/web/accessibility.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags ``.

```
\boutline\s*:\s*(?:none|0)\b(?![^}]*(?:box-shadow|outline-offset|outline:\s*\d))
```

## Refused

```
button:focus { outline: none; }
```

## Passes

```
button:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--ring); }
```
