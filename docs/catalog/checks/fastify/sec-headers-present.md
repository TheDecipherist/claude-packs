<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sec-headers-present

`sec-headers-present`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/sec-headers-present.json)

An app file that creates the Fastify instance must register helmet (inside the single isProd switch). Its absence is invisible in a diff; this check sees the whole file.

The rule it holds: [security-one-switch](../../rules/fastify/security-one-switch.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``, mode `needs`.

```
\bFastify\s*\(|\bfastify\s*\(\s*\{
```

## Refused

```
const app = Fastify({ logger });
await app.register(rateLimit, {});
```

## Passes

```
const app = Fastify({ logger });
if (isProd) { await app.register(helmet, { contentSecurityPolicy: csp }); await app.register(rateLimit, {}); }
```
