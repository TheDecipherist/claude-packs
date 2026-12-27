<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# external-link-rel

`external-link-rel`, a lesson check of the `html-ui` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/html-ui/checks/external-link-rel.json)

rel="noreferrer" without noopener leaves window.opener to the target page. Both, always.

The rule it holds: [server-html-escapes-everything](../../rules/html-ui/server-html-escapes-everything.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/test/**`.

## The pattern

Flags ``.

```
rel\s*=\s*[\"'](?![^\"']*noopener)[^\"']*noreferrer[^\"']*[\"']
```

## Refused

```
<a href="${url}" rel="noreferrer">
```

## Passes

```
<a href="${url}" target="_blank" rel="noopener noreferrer">
```
