<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# line-under-200-chars

`line-under-200-chars`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/line-under-200-chars.json)

A 200+ character line hides awaits inside ternaries inside object literals, or holds a 1,100-character description string. Split it, or move the text to a descriptions table.

The rule it holds: [ts-source-stays-plain](../../rules/js-ts/ts-source-stays-plain.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.min.*`, `**/*.d.ts`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/scripts/**`, `**/templates/**`, `**/views/**`, `**/ui/**`, `**/*.view.ts`, `**/*generated*`, `**/data/**`.

## The pattern

Flags `m`.

```
^(?!\s*(?:import\b|export \{|export \*)).{201,}$
```

## Refused

```
const x = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
```

## Passes

```
const x = DESCRIPTIONS.longTool;   // the long text lives in descriptions.ts
```
