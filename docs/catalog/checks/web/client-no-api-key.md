<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# client-no-api-key

`client-no-api-key`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/client-no-api-key.json)

A key or connection string under app/, components/, client/ or public/ ships to every browser. Server-side only, through the env module.

The rule it holds: [client-boundaries](../../rules/web/client-boundaries.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.stories.*`, `**/app/api/**`, `**/route.ts`, `**/route.js`.

## The pattern

Flags ``.

```
sk-ant-|ANTHROPIC_API_KEY|OPENAI_API_KEY|MONGODB_URI|mongodb(?:\+srv)?://
```

## Refused

```
const key = process.env.ANTHROPIC_API_KEY;
```

## Passes

```
const res = await fetch('/api/critic', { method: 'POST', body });
```
