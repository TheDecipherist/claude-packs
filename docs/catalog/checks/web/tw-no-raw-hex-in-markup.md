<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# tw-no-raw-hex-in-markup

`tw-no-raw-hex-in-markup`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/tw-no-raw-hex-in-markup.json)

A hex colour in a page or component is a value outside the token system; it drifts and has no dark: pair. Declare it once in @theme and use the utility.

The rule it holds: [ui-primitives-one-module](../../rules/web/ui-primitives-one-module.md).

It reads `**/*.tsx`, `**/*.jsx`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.stories.*`, `**/tokens*`, `**/theme*`, `**/components/ui/**`, `**/email/**`, `**/emails/**`, `**/mail/**`.

## The pattern

Flags ``.

```
#[0-9a-fA-F]{6}\b
```

## Refused

```
<div className="bg-[#1f2937]">
```

## Passes

```
<div className="bg-surface-2">
```
