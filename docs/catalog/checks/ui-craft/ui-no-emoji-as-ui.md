<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-emoji-as-ui

`ui-no-emoji-as-ui`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-emoji-as-ui.json)

Emoji as icons or bullets read as generated. Use words, or one icon set.

The rule it holds: [no-generated-look](../../rules/ui-craft/no-generated-look.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags `u`.

```
[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]
```

## Refused

```
<li>🚀 Fast</li>
```

## Passes

```
<li>Fast</li>
```
