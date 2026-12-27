<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cookie-host-prefix

`cookie-host-prefix`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/cookie-host-prefix.json)

A session cookie without the __Host- prefix can be set by a subdomain or over plain HTTP. __Host- forces secure, path=/ and no domain.

The rule it holds: [trust-config-not-headers](../../rules/fastify/trust-config-not-headers.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\bsetCookie\s*\(\s*['\"](?!__Host-)
```

## Refused

```
reply.setCookie('ui_session', token, { httpOnly: true, path: '/ui' });
```

## Passes

```
reply.setCookie('__Host-session', token, { httpOnly: true, secure: true, path: '/', sameSite: 'lax' });
```
