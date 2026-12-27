<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# tui-entry-restores-terminal

`tui-entry-restores-terminal`, a lesson check of the `tui` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/tui/checks/tui-entry-restores-terminal.json)

Entering the alternate screen or raw mode without an exit handler that restores them strands the user in a broken terminal after a crash. process.once('exit', restore), registered before the first render.

The rule it holds: [tui-resize-and-screen](../../rules/tui/tui-resize-and-screen.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/test/**`.

## The pattern

Flags ``, mode `needs`.

```
\?1049h|setRawMode\s*\(\s*true\s*\)
```

## Refused

```
process.stdout.write('\x1B[?1049h\x1B[?25l');
const { waitUntilExit } = render(<App />);
```

## Passes

```
process.stdout.write('\x1B[?1049h\x1B[?25l');
const restore = () => process.stdout.write('\x1B[?25h\x1B[?1049l');
process.once('exit', restore);
const { waitUntilExit } = render(<App />);
```
