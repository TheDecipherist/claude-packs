<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# origin-from-config-not-host

`origin-from-config-not-host`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/origin-from-config-not-host.json)

Host and x-forwarded-* headers are client-controlled unless the proxy sets them. Origin, issuer, redirects and cookie flags come from PUBLIC_URL in the env schema.

The rule it holds: [trust-config-not-headers](../../rules/fastify/trust-config-not-headers.md).

It reads `**/ui/**/*.ts`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/env.*`, `**/config.*`, `**/config/**`, `**/proxy.*`.

## The pattern

Flags ``.

```
\bheaders\s*(?:\.host\b|\[\s*['\"](?:host|x-forwarded-proto|x-forwarded-host|x-forwarded-for)['\"]\s*\])
```

## Refused

```
const proto = req.headers['x-forwarded-proto'] ?? 'http';
const origin = `${proto}://${req.headers.host}`;
```

## Passes

```
const origin = env.PUBLIC_URL;
```
