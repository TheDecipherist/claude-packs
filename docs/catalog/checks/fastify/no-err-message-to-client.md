<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-err-message-to-client

`no-err-message-to-client`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/no-err-message-to-client.json)

err.message in a response leaks hostnames, index names and connection detail. The client gets a controlled message or a correlation id; the stack goes to the log.

The rule it holds: [security-one-switch](../../rules/fastify/security-one-switch.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\b(?:message|error|detail)\s*:\s*(?:err|error|e|ex)\.message\b|\.send\s*\(\s*(?:err|error|e)\.message\b
```

## Refused

```
return reply.code(500).send({ error: { code: 'INTERNAL', message: err.message } });
```

## Passes

```
request.log.error({ err }, 'unhandled');
return reply.code(500).send({ error: { code: 'INTERNAL', message: 'internal error', correlation_id: request.id } });
```
