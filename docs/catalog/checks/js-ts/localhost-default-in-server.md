<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# localhost-default-in-server

`localhost-default-in-server`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/localhost-default-in-server.json)

A production default of localhost sends real traffic nowhere, silently.

The rule it holds: [env-through-config](../../rules/js-ts/env-through-config.md).

, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/dashboard/**`, `**/client/**`, `**/public/**`, `**/web/**`, `**/scripts/**`, `**/cli/**`.

## The pattern

Flags ``.

```
(?:\?\?|\|\|)\s*['"`]https?://(?:localhost|127\.0\.0\.1)
```

## Refused

```
const url = process.env.DASHBOARD_URL ?? 'http://localhost:3002';
```

## Passes

```
const url = env.DASHBOARD_URL;
```
