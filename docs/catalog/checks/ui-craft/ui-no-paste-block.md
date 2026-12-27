<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-paste-block

`ui-no-paste-block`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-paste-block.json)

Blocking paste breaks password managers and punishes careful people.

The rule it holds: [forms-never-fight](../../rules/ui-craft/forms-never-fight.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
onPaste=\{[^}\n]*preventDefault|addEventListener\(\s*['"]paste['"][^\n]*preventDefault
```

## Refused

```
<input onPaste={(e) => e.preventDefault()} />
```

## Passes

```
<input name="code" />
```
