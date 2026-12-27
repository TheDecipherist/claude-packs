<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# guard-fails-open

`guard-fails-open`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/guard-fails-open.json)

A guard that needs its input to exist before it refuses anything turns a missing value into full access.

The rule it holds: [routes-scope-to-the-caller](../../rules/http-api/routes-scope-to-the-caller.md).

It reads `**/app/api/**/route.ts`, `**/app/api/**/route.js`, `**/routes/**/*.ts`, `**/routes/**/*.js`, `**/middleware*`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\.length\s*>\s*0\s*&&\s*!\s*[\w.]+\.(?:includes|has|some)\(|\bif\s*\(\s*!?[A-Za-z_]*(?:SECRET|TOKEN|ALLOWED|API_KEY)\w*\s*&&\s*[^\n]*(?:!==?|!\s*[A-Z_a-z]+\.)
```

## Refused

```
if (ids.length > 0 && !ids.includes(siteId)) return forbidden();
if (CRON_SECRET && header !== expected) return unauthorized();
```

## Passes

```
if (!ids.includes(siteId)) return forbidden();
if (!CRON_SECRET) throw new Error('CRON_SECRET unset');
```
