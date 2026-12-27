<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# tui-resize-listener-removed

`tui-resize-listener-removed`, a lesson check of the `tui` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/tui/checks/tui-resize-listener-removed.json)

A resize listener that is never removed keeps rendering into a terminal the TUI has left, over the shell prompt. Every process.stdout.on('resize') has its off() on exit.

The rule it holds: [tui-resize-and-screen](../../rules/tui/tui-resize-and-screen.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/test/**`.

## The pattern

Flags ``, mode `needs`.

```
process\.stdout\.on\s*\(\s*['\"]resize['\"]
```

## Refused

```
process.stdout.on('resize', onResize);
```

## Passes

```
process.stdout.on('resize', onResize);
const exit = () => { process.stdout.off('resize', onResize); };
```
