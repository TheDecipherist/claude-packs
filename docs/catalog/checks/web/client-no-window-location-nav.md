<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# client-no-window-location-nav

`client-no-window-location-nav`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/client-no-window-location-nav.json)

window.location for an internal route throws away SPA state and prefetching, and re-triggers the dev unstyled flash on every click. Use the router; mark external URLs and downloads with // allow location nav.

The rule it holds: [client-boundaries](../../rules/web/client-boundaries.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.stories.*`, `**/public/**`.

## The pattern

Flags `m`.

```
^(?!.*allow location nav).*window\.location\.(?:href\s*=(?!\s*['"`]https?://)|assign\s*\((?!\s*['"`]https?://)|replace\s*\((?!\s*['"`]https?://)|reload\s*\()
```

## Refused

```
window.location.href = '/admin/tools';
```

## Passes

```
router.push('/admin/tools');
window.location.href = file.downloadUrl; // allow location nav
```
