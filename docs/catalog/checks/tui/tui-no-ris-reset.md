<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# tui-no-ris-reset

`tui-no-ris-reset`, a lesson check of the `tui` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/tui/checks/tui-no-ris-reset.json)

\x1Bc (RIS) resets the whole terminal: colours, font, cursor settings, and behaves differently per emulator. Clear with \x1B[2J\x1B[H.

The rule it holds: [tui-resize-and-screen](../../rules/tui/tui-resize-and-screen.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/test/**`.

## The pattern

Flags ``.

```
\\x1[bB]c(?![0-9A-Za-z])|\\u001[bB]c(?![0-9A-Za-z])|\\033c(?![0-9A-Za-z])
```

## Refused

```
process.stdout.write('\x1Bc');
```

## Passes

```
process.stdout.write('\x1B[2J\x1B[H');
```
