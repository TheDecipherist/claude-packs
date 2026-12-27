<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# user-bytes-need-disposition

`user-bytes-need-disposition`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/user-bytes-need-disposition.json)

Serving uploaded bytes inline with their stored mime on the app origin is stored XSS: a text/html or image/svg+xml upload runs with the session cookie. Content-Disposition: attachment, or an allow-listed type.

The rule it holds: [trust-config-not-headers](../../rules/fastify/trust-config-not-headers.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags `i`, mode `needs`.

```
\.type\(\s*[\w.]+\.(?:mime|mimeType|contentType|content_type)\b
```

## Refused

```
return reply.type(got.meta.mime).send(got.bytes);
```

## Passes

```
return reply.header('Content-Disposition', `attachment; filename="${safeName}"`).type(got.meta.mime).send(got.bytes);
```
