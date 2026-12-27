<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cors-needs-origin

`cors-needs-origin`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/cors-needs-origin.json)

The default branch of a security decision must deny. CORS with credentials and no origin list trusts any site.

The rule it holds: [routes-scope-to-the-caller](../../rules/http-api/routes-scope-to-the-caller.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\bcors\(\s*(?:\)|\{\s*credentials\s*:\s*true\s*\}\s*\)|\{\s*origin\s*:\s*(?:true|'\*')\b)
```

## Refused

```
app.use(cors({ credentials: true }));
```

## Passes

```
app.use(cors({ origin: env.ALLOWED_ORIGINS, credentials: true }));
```
