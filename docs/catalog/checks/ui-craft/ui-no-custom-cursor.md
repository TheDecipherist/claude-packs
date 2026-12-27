<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-custom-cursor

`ui-no-custom-cursor`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-custom-cursor.json)

A custom cursor costs usability and reads as a gimmick. Use the cursor that names the action.

The rule it holds: [pointer-feedback](../../rules/ui-craft/pointer-feedback.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
cursor:\s*url\(
```

## Refused

```
.hero { cursor: url(/dot.png), auto; }
```

## Passes

```
.hero { cursor: pointer; }
```
