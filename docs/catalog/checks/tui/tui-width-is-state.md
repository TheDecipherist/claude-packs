<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# tui-width-is-state

`tui-width-is-state`, a lesson check of the `tui` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/tui/checks/tui-width-is-state.json)

A value computed from process.stdout.columns at render time keeps its old width after a resize until the next keypress. In a React/Ink component the width is state updated by the resize handler.

The rule it holds: [tui-resize-and-screen](../../rules/tui/tui-resize-and-screen.md).

It reads `**/*.tsx`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/test/**`, `**/bin/**`, `**/cli.tsx`, `**/index.tsx`, `**/main.tsx`.

## The pattern

Flags ``, mode `needs`.

```
process\.stdout\.columns
```

## Refused

```
const divider = '\u2500'.repeat(process.stdout.columns ?? 80);
```

## Passes

```
const [termWidth, setTermWidth] = useState(process.stdout.columns ?? 80);
useEffect(() => { const on = () => setTermWidth(process.stdout.columns ?? 80); process.stdout.on('resize', on); return () => { process.stdout.off('resize', on); }; }, []);
```
