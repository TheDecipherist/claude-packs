<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-index-numbering

`ui-no-index-numbering`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-index-numbering.json)

01, 02, 03 beside headings is costume, not order. Use position, or a real <ol>.

The rule it holds: [no-generated-look](../../rules/ui-craft/no-generated-look.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
>\s*0[1-9]\s*</(?:span|div|p|small)>
```

## Refused

```
<span>01</span><h3>Fast</h3>
```

## Passes

```
<ol><li>Fast</li></ol>
<span>12</span>
```
