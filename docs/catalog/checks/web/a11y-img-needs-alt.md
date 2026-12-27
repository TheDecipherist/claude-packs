<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# a11y-img-needs-alt

`a11y-img-needs-alt`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/a11y-img-needs-alt.json)

An <img> with no alt attribute reads its filename to screen readers. Describe it, or alt="" for decorative.

The rule it holds: [accessibility](../../rules/web/accessibility.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.stories.*`.

## The pattern

Flags ``.

```
<img\b(?![^>]*\balt\s*=)[^>]*>
```

## Refused

```
<img src="/hero.png" width="800" height="400">
```

## Passes

```
<img src="/hero.png" alt="The Decipherist studio desk" width="800" height="400">
<img src="/divider.svg" alt="" width="40" height="4">
```
