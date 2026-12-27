<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# tui-gates-on-tty

`tui-gates-on-tty`, a lesson check of the `tui` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/tui/checks/tui-gates-on-tty.json)

A TUI started on a non-TTY stdout (CI, a pipe, a log) writes escape codes into the log and reads stdin that never answers. Gate on isTTY and a minimum size, fall back to plain output.

The rule it holds: [tui-resize-and-screen](../../rules/tui/tui-resize-and-screen.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/test/**`.

## The pattern

Flags ``, mode `needs`.

```
\?1049h|setRawMode\s*\(\s*true\s*\)|\brender\s*\(\s*<
```

## Refused

```
process.stdout.write('\x1B[?1049h');
render(<App />);
```

## Passes

```
if (!process.stdin.isTTY || !process.stdout.isTTY) return printPlain(report);
process.stdout.write('\x1B[?1049h');
render(<App />);
```
