<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-scroll-hijack

`ui-no-scroll-hijack`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-scroll-hijack.json)

Capturing the wheel takes scrolling away from the person. Native scroll only.

The rule it holds: [motion-is-rare](../../rules/ui-craft/motion-is-rare.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
addEventListener\(\s*['"](?:wheel|mousewheel|touchmove)['"][^\n]*preventDefault
```

## Refused

```
window.addEventListener('wheel', (e) => { e.preventDefault(); move(e); }, { passive: false });
```

## Passes

```
window.addEventListener('scroll', onScroll, { passive: true });
```
