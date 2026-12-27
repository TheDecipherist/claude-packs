<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-trust-proxy-true

`no-trust-proxy-true`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/no-trust-proxy-true.json)

trustProxy: true makes req.ip the leftmost X-Forwarded-For value, so every spoofed header is a fresh rate-limit bucket. Use the ingress hop count or an address list.

The rule it holds: [security-one-switch](../../rules/fastify/security-one-switch.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\btrustProxy\s*:\s*true\b|trust proxy['\"]?\s*,\s*true
```

## Refused

```
const app = Fastify({ trustProxy: true });
```

## Passes

```
const app = Fastify({ trustProxy: 1 });
```
