<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-inline-style

`no-inline-style`, a lesson check of the `html-ui` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/html-ui/checks/no-inline-style.json)

style="…" in server HTML is dropped by a nonce-only production CSP, so prod renders differently from dev. Put it in the nonce'd stylesheet.

The rule it holds: [server-html-escapes-everything](../../rules/html-ui/server-html-escapes-everything.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/test/**`, `**/css.*`, `**/styles.*`.

## The pattern

Flags ``.

```
\bstyle\s*=\s*[\"']
```

## Refused

```
<span style="color: var(--muted)">
```

## Passes

```
<span class="muted">
```
